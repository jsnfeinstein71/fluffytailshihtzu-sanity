import 'server-only'
import {revalidateTag} from 'next/cache'
import {createHash,createHmac,randomUUID,timingSafeEqual} from 'node:crypto'
import sharp from 'sharp'
import {getOperatorClient} from './operator-client'
import {client as publicClient} from './client'
import {privateRecordId} from './private-records'
import {savedFamily,commitFamilyRecords} from './family-lifecycle'
import {WorkspaceError,requireWorkspace} from './workspace'
import {liveWorkspaceEnabled,syntheticWorkspaceEnabled,workspaceNamespace} from '@/lib/workspace-mode'
import {feedbackPhotoLimit,conservativeDisplayName,feedbackInvitationCopy,feedbackDatePrecision,type FeedbackInvitationView,type FeedbackSubmissionView,type FeedbackStatus,type PublicStory} from '@/lib/feedback'

type Base={_id:string;_rev:string;_type:string;workspace:string}
type Invitation=Base&{familyId:string;tokenHash:string;createdAt:string;expiresAt:string;usedAt?:string;revokedAt?:string;submissionId?:string;displayName:string;puppyName:string}
type Photo={originalBase64:string;contentType:string;filename:string;derivativeBase64:string;sha256:string}
type Submission=Base&Omit<FeedbackSubmissionView,'id'|'photoUrl'>&{publicId:string;photo?:Photo;hasPhoto?:boolean}
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
const invitationPattern=/^private\.feedbackInvitation\.[a-f0-9]{64}$/
const submissionPattern=/^private\.feedbackSubmission\.[a-f0-9]{64}$/
const publicPattern=/^family-story-[a-f0-9]{64}$/
const hash=(value:string|Buffer)=>createHash('sha256').update(value).digest('hex')
const conflict=(error:unknown)=>(error as {statusCode?:number})?.statusCode===409
const now=()=>new Date().toISOString()
function requireFeedback(){if(process.env.FLUFFYTAIL_FEEDBACK_ENABLED!=='1'||!liveWorkspaceEnabled()&&!syntheticWorkspaceEnabled())throw new WorkspaceError('Feedback is not available here yet.',503);requireWorkspace()}
function secret(){requireFeedback();const value=process.env.FEEDBACK_INVITATION_SECRET;if(!value||value.length<43)throw new WorkspaceError('Feedback invitations are not configured.',503);return value}
function publicOrigin(){requireFeedback();const value=liveWorkspaceEnabled()?'https://www.fluffytailshihtzu.com':process.env.FEEDBACK_PUBLIC_ORIGIN;if(!value)throw new WorkspaceError('The feedback address is not configured.',503);const url=new URL(value);if(url.origin!==value||url.username||url.password||!liveWorkspaceEnabled()&&(url.hostname.endsWith('fluffytailshihtzu.com')||url.protocol!=='https:'&&url.hostname!=='localhost'))throw new WorkspaceError('The feedback address is not configured.',503);return value}
const tokenFor=(id:string)=>id.slice('private.feedbackInvitation.'.length)+'.'+createHmac('sha256',secret()).update('feedback-v1:'+workspaceNamespace()+':'+id).digest('base64url')
function invitationId(token:unknown){if(typeof token!=='string'||!/^([a-f0-9]{64})\.([\w-]{43})$/.test(token))return null;const id='private.feedbackInvitation.'+token.slice(0,64);const expected=tokenFor(id);return timingSafeEqual(Buffer.from(expected),Buffer.from(token))?id:null}
const inviteState=(i:Invitation):FeedbackInvitationView['status']=>i.usedAt?'used':i.revokedAt?'revoked':Date.parse(i.expiresAt)<=Date.now()?'expired':'open'
function invitationView(i:Invitation):FeedbackInvitationView{return {id:i._id,familyId:i.familyId,createdAt:i.createdAt,expiresAt:i.expiresAt,status:inviteState(i),...(inviteState(i)==='open'?{link:publicOrigin()+'/feedback#'+tokenFor(i._id)}:{}),...(i.usedAt?{usedAt:i.usedAt}:{}),...(i.revokedAt?{revokedAt:i.revokedAt}:{}),...(i.submissionId?{submissionId:i.submissionId}:{})}}
function submissionView(s:Submission):FeedbackSubmissionView{return {id:s._id,familyId:s.familyId,invitationId:s.invitationId,originalText:s.originalText,displayName:s.displayName,puppyName:s.puppyName,originalDate:s.originalDate,receivedAt:s.receivedAt,state:s.state,publicText:s.publicText,publicDisplayName:s.publicDisplayName,publicPuppyName:s.publicPuppyName,featured:s.featured,order:s.order,source:s.source,provenance:s.provenance,publicationAllowed:s.publicationAllowed,...(s.publicationPermission?{publicationPermission:s.publicationPermission}:{}),history:s.history,...(s.photo||s.hasPhoto?{photoUrl:'/inbox/workspace/api/feedback/photo/'+s._id}:{})}}
async function invitationById(id:string){requireFeedback();if(!invitationPattern.test(id))throw new WorkspaceError('Invitation not found.',404);const item=await getOperatorClient().getDocument<Invitation>(id);if(!item||item._type!=='feedbackInvitation'||item.workspace!==workspaceNamespace())throw new WorkspaceError('Invitation not found.',404);return item}
async function submissionById(id:string){requireFeedback();if(!submissionPattern.test(id))throw new WorkspaceError('Feedback not found.',404);const item=await getOperatorClient().getDocument<Submission>(id);if(!item||item._type!=='feedbackSubmission'||item.workspace!==workspaceNamespace())throw new WorkspaceError('Feedback not found.',404);return item}
export async function invitationForMessage(familyId:string,id:string){const i=await invitationById(id);if(i.familyId!==familyId)throw new WorkspaceError('That invitation belongs to a different family.',409);await savedFamily(familyId);if(inviteState(i)!=='open')throw new WorkspaceError('This feedback invitation has been used, expired or revoked. Remove it or create a new invitation.',409);return {id:i._id,link:publicOrigin()+'/feedback#'+tokenFor(i._id),displayName:i.displayName,expiresAt:i.expiresAt}}
export async function invitationForDraft(familyId:string,id:string){const i=await invitationById(id);if(i.familyId!==familyId)throw new WorkspaceError('That invitation belongs to a different family.',409);await savedFamily(familyId);return invitationView(i)}
export async function invitationInText(familyId:string,body:string){
 const links=body.match(/https?:\/\/[^\s<>]+\/feedback#[^\s<>]+/g)||[]
 if(!links.length)return null
 if(links.length!==1)throw new WorkspaceError('Include only one feedback invitation in this message.')
 let url:URL;try{url=new URL(links[0])}catch{throw new WorkspaceError('This feedback link is not valid.')}
 const id=invitationId(url.hash.slice(1))
 if(!id||url.origin!==publicOrigin()||url.pathname!=='/feedback'||url.search)throw new WorkspaceError('Use this family’s current feedback invitation.',409)
 await invitationForMessage(familyId,id);return {id}
}
export async function listFeedback(familyId?:string){
 requireFeedback();if(familyId)await savedFamily(familyId)
 // List refreshes never download original uploads or derivative bytes.
 const client=getOperatorClient(),records=await client.fetch<(Invitation|Submission)[]>('*[_type in ["feedbackInvitation","feedbackSubmission"] && workspace == $workspace && (!defined($familyId) || familyId == $familyId)] | order(createdAt desc,receivedAt desc)[0...501]{_id,_type,familyId,invitationId,createdAt,expiresAt,usedAt,revokedAt,submissionId,originalText,displayName,puppyName,originalDate,receivedAt,state,publicText,publicDisplayName,publicPuppyName,featured,order,source,provenance,publicationAllowed,publicationPermission,history,"hasPhoto":defined(photo)}',{workspace:workspaceNamespace(),familyId:familyId||null},{cache:'no-store'})
 if(records.length>500)throw new WorkspaceError('More than 500 feedback records need paginated review.',409)
 const invitations=records.filter((r):r is Invitation=>r._type==='feedbackInvitation').map(invitationView)
 const delivery= invitations.length?await client.fetch<{_type:string;feedbackInvitationId:string;state?:string;status?:string;delivery?:string;createdAt?:string;receivedAt?:string}[]>('*[_type in ["staffOutgoingEmail","smsMessage"] && workspace == $workspace && feedbackInvitationId in $ids] | order(createdAt desc,receivedAt desc)[0...500]{_type,feedbackInvitationId,state,status,delivery,createdAt,receivedAt}',{workspace:workspaceNamespace(),ids:invitations.map(i=>i.id)},{cache:'no-store'}):[]
 return {invitations:invitations.map(i=>({...i,delivery:delivery.filter(d=>d.feedbackInvitationId===i.id).map(d=>({channel:d._type==='smsMessage'?'text' as const:'email' as const,status:d.state||d.status||'prepared',delivery:d.delivery||'unconfirmed',at:d.createdAt||d.receivedAt||''}))})),submissions:records.filter((r):r is Submission=>r._type==='feedbackSubmission').map(submissionView)}
}
async function preparedInvitation(i:Invitation){const message=await invitationForMessage(i.familyId,i._id);return {invitation:invitationView(i),link:message.link,body:feedbackInvitationCopy+'\n\nShare your feedback: '+message.link}}
export async function createFeedbackInvitation(familyId:string,requestId:string,replaces?:string){
 requireFeedback();if(!uuid.test(requestId))throw new WorkspaceError('A valid invitation request is required.')
 const family=await savedFamily(familyId),client=getOperatorClient(),id=privateRecordId('feedbackInvitation',workspaceNamespace()+':'+familyId+':'+requestId),slotId=privateRecordId('feedbackSlot',workspaceNamespace()+':'+familyId)
 const old=replaces?await invitationById(replaces):null
 if(old&&old.familyId!==familyId)throw new WorkspaceError('Choose this family’s invitation.',409)
 for(let attempt=0;attempt<3;attempt++){
  const exists=await client.getDocument<Invitation>(id);if(exists)return preparedInvitation(exists)
  const slot=await client.getDocument<Base&{activeId:string}>(slotId),current=slot?await invitationById(slot.activeId):null
  if(current&&inviteState(current)==='open'&&(!replaces||current._id!==replaces))return preparedInvitation(current)
  const token=tokenFor(id),createdAt=now(),doc={_id:id,_type:'feedbackInvitation',workspace:workspaceNamespace(),familyId,tokenHash:hash(token),createdAt,expiresAt:new Date(Date.now()+30*86400000).toISOString(),displayName:conservativeDisplayName(family.profile.name),puppyName:''}
  try{
   await commitFamilyRecords(familyId,tx=>{
    tx=tx.create(doc)
    tx=slot?tx.patch(slotId,p=>p.ifRevisionId(slot._rev).set({activeId:id})):tx.create({_id:slotId,_type:'feedbackSlot',workspace:workspaceNamespace(),familyId,activeId:id})
    if(current&&!current.revokedAt&&!current.usedAt)tx=tx.patch(current._id,p=>p.ifRevisionId(current._rev).set({revokedAt:createdAt}))
    return tx
   },[id,slotId],true)
   return preparedInvitation(await invitationById(id))
  }catch(error){if(!conflict(error)||attempt===2)throw error}
 }
 throw new WorkspaceError('The invitation changed. Refresh and try again.',409)
}
export async function feedbackStatus(token:unknown):Promise<FeedbackStatus>{requireFeedback();const id=invitationId(token);if(!id)return {status:'invalid'};const i=await getOperatorClient().getDocument<Invitation>(id);if(!i||i._type!=='feedbackInvitation'||i.workspace!==workspaceNamespace()||i.tokenHash!==hash(String(token)))return {status:'invalid'};const state=inviteState(i);return state==='open'?{status:'ready',displayName:i.displayName,puppyName:i.puppyName}:{status:state}}
function text(value:unknown,max:number,optional=false){if(value===undefined&&optional)return '';if(typeof value!=='string'||value.length>max||!optional&&!value.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value))throw new WorkspaceError('Please check your feedback and display name.');return value}
export async function prepareFeedbackPhoto(value:unknown):Promise<Photo|undefined>{if(value===undefined||value===null)return undefined;if(!value||typeof value!=='object'||Array.isArray(value))throw new WorkspaceError('Choose a JPG, PNG or WebP photo.');const photo=value as Record<string,unknown>;if(!['image/jpeg','image/png','image/webp'].includes(String(photo.contentType))||typeof photo.contentBase64!=='string'||photo.contentBase64.length>Math.ceil(feedbackPhotoLimit/3)*4||! /^[A-Za-z0-9+/]*={0,2}$/.test(photo.contentBase64)||photo.contentBase64.length%4)throw new WorkspaceError('Use a JPG, PNG or WebP photo up to 2.5 MB.');const bytes=Buffer.from(photo.contentBase64,'base64');if(!bytes.length||bytes.length>feedbackPhotoLimit)throw new WorkspaceError('Use a photo up to 2.5 MB.');try{const image=sharp(bytes,{limitInputPixels:20_000_000,animated:false,failOn:'warning'}),meta=await image.metadata();if(!['jpeg','png','webp'].includes(meta.format||'')||!meta.width||!meta.height||(meta.pages||1)>1)throw new Error('Unsupported');const format=meta.format==='jpeg'?'image/jpeg':'image/'+meta.format;if(format!==photo.contentType)throw new Error('Type mismatch');const derivative=await image.rotate().resize({width:1400,height:1400,fit:'inside',withoutEnlargement:true}).flatten({background:'#f8f5ef'}).jpeg({quality:85}).toBuffer();return {originalBase64:photo.contentBase64,contentType:format,filename:text(photo.filename||'puppy-photo',120),derivativeBase64:derivative.toString('base64'),sha256:hash(bytes)}}catch{throw new WorkspaceError('This photo could not be opened. Use a non-animated JPG, PNG or WebP up to 20 megapixels.')}}
export async function submitFeedback(input:Record<string,unknown>){requireFeedback();const id=invitationId(input.token);if(!id)throw new WorkspaceError('This invitation is not valid. Please contact Jeanne for a new link.',404);const i=await invitationById(id);if(i.tokenHash!==hash(String(input.token)))throw new WorkspaceError('This invitation is not valid.',404);if(i.usedAt)return {submitted:true};if(inviteState(i)!=='open')throw new WorkspaceError('This invitation is no longer available. Please contact Jeanne for a new link.',410);const originalText=text(input.feedback,6000),displayName=text(input.displayName,80),puppyName=text(input.puppyName,80,true),photo=await prepareFeedbackPhoto(input.photo);if(inviteState(i)!=='open')throw new WorkspaceError('This invitation has expired. Please contact Jeanne for a new link.',410);const sid=privateRecordId('feedbackSubmission',i._id),receivedAt=now();const submission={_id:sid,_type:'feedbackSubmission',workspace:workspaceNamespace(),familyId:i.familyId,invitationId:i._id,publicId:'family-story-'+hash(randomUUID()),originalText,displayName,puppyName,originalDate:receivedAt,receivedAt,state:'private',publicText:originalText,publicDisplayName:displayName,publicPuppyName:puppyName,featured:false,order:0,source:'invitation',publicationAllowed:true,history:[],...(photo?{photo}:{})};try{await commitFamilyRecords(i.familyId,tx=>tx.create(submission).patch(i._id,p=>p.ifRevisionId(i._rev).set({usedAt:receivedAt,submissionId:sid})),[sid],true)}catch(error){if(conflict(error)){const latest=await invitationById(id);if(latest.usedAt&&latest.submissionId===sid)return {submitted:true};throw new WorkspaceError('Your invitation changed. Please check it again before submitting.',409)}throw error}return {submitted:true}}
export async function manageFeedback(input:Record<string,unknown>,actor:string){requireFeedback();if(input.action==='prepare')return preparedInvitation(await invitationById(String(input.invitationId||'')));if(input.action==='invite')return createFeedbackInvitation(String(input.familyId||''),String(input.requestId||''));if(input.action==='reissue'){const old=await invitationById(String(input.invitationId||''));return createFeedbackInvitation(old.familyId,String(input.requestId||''),old._id)}if(input.action==='revoke'){const i=await invitationById(String(input.invitationId||''));if(!i.revokedAt&&!i.usedAt)await getOperatorClient().patch(i._id).ifRevisionId(i._rev).set({revokedAt:now()}).commit({visibility:'sync'});return {}}
 if(!['publish','unpublish','keep-private'].includes(String(input.action)))throw new WorkspaceError('Choose a feedback action.');const s=await submissionById(String(input.submissionId||''));if(input.action==='publish'&&!s.publicationAllowed)throw new WorkspaceError('Confirm permission to reuse this imported story before publication.',409);if(!actor)throw new WorkspaceError('A staff identity is required.',401);const publicText=input.action==='publish'?text(input.publicText,6000):s.publicText,displayName=input.action==='publish'?text(input.displayName,80):s.publicDisplayName,puppyName=input.action==='publish'?text(input.puppyName,80,true):s.publicPuppyName;const featured=input.action==='publish'?input.featured===true:s.featured,order=input.action==='publish'?Number(input.order??0):s.order;if(!Number.isSafeInteger(order)||order<0||order>99999)throw new WorkspaceError('Choose an order between 0 and 99999.');const at=now(),state=input.action==='publish'?'published':'private';const history=[...s.history,{_key:randomUUID(),action:String(input.action),actor,at}];if(history.length>1000)throw new WorkspaceError('This story history needs administrator review.',409);let tx=getOperatorClient().transaction().patch(s._id,p=>p.ifRevisionId(s._rev).set({state,publicText,publicDisplayName:displayName,publicPuppyName:puppyName,featured,order,history}));tx=tx.delete(s.publicId);if(state==='published')tx=tx.create({_id:s.publicId,_type:'familyStory',workspace:workspaceNamespace(),text:publicText,displayName,puppyName,originalDate:s.originalDate,featured,order,publishedAt:at,...(s.photo?{imageBase64:s.photo.derivativeBase64,imageType:'image/jpeg'}:{})});await tx.commit({visibility:'sync'});revalidateTag('public-feedback',{expire:0});return {}}
export async function listPublicStories():Promise<PublicStory[]>{if(process.env.FLUFFYTAIL_FEEDBACK_ENABLED!=='1')return [];if(!liveWorkspaceEnabled()&&!syntheticWorkspaceEnabled())return [];const records=await publicClient.fetch<{_id:string;text:string;displayName:string;puppyName:string;originalDate:string|null;featured:boolean;order:number;hasPhoto:boolean}[]>('*[_type == "familyStory" && workspace == $workspace && _id match "family-story-*"] | order(featured desc,order asc,publishedAt desc)[0...200]{_id,text,displayName,puppyName,originalDate,featured,order,"hasPhoto":defined(imageBase64)}',{workspace:workspaceNamespace()},{perspective:'published',next:{revalidate:60,tags:['public-feedback']}});return records.filter(r=>publicPattern.test(r._id)).map(r=>({id:r._id,text:r.text,displayName:r.displayName,puppyName:r.puppyName||'',originalDate:r.originalDate||null,featured:r.featured===true,order:r.order||0,...(r.hasPhoto?{photoUrl:'/api/feedback/photo/'+r._id}:{})}))}
export async function publicFeedbackPhoto(id:string){if(process.env.FLUFFYTAIL_FEEDBACK_ENABLED!=='1'||!liveWorkspaceEnabled()&&!syntheticWorkspaceEnabled()||!publicPattern.test(id))return null;const record=await publicClient.fetch<{imageBase64?:string;imageType?:string}|null>('*[_type == "familyStory" && workspace == $workspace && _id == $id][0]{imageBase64,imageType}',{id,workspace:workspaceNamespace()},{cache:'no-store'});return record?.imageBase64&&record.imageType==='image/jpeg'?Buffer.from(record.imageBase64,'base64'):null}
export async function privateFeedbackPhoto(id:string,original=false){const s=await submissionById(id);if(!s.photo)throw new WorkspaceError('Photo not found.',404);return {bytes:Buffer.from(original?s.photo.originalBase64:s.photo.derivativeBase64,'base64'),contentType:original?s.photo.contentType:'image/jpeg'}}
export async function importFeedback(input:{source:string;sourceId:string;originalUrl?:string;attribution:string;permissionNote:string;publicationAllowed:boolean;originalText:string;originalDate:string|null;displayName:string;puppyName?:string;familyId?:string},actor:string){
 requireFeedback()
 if(!input||typeof input!=='object'||!actor)throw new WorkspaceError('Record the original source and attribution.')
 const source=text(input.source,100),sourceId=text(input.sourceId,250),attribution=text(input.attribution,200),permissionNote=text(input.permissionNote,2000),originalText=text(input.originalText,6000),displayName=text(input.displayName,80),puppyName=text(input.puppyName,80,true)
 if(input.originalDate!==null&&!feedbackDatePrecision(input.originalDate))throw new WorkspaceError('Use the known source month (YYYY-MM), exact date (YYYY-MM-DD), or complete ISO timestamp; leave unknown dates blank.')
 if(input.originalUrl){let url:URL;try{url=new URL(input.originalUrl)}catch{throw new WorkspaceError('Record a valid source URL.')};if(input.originalUrl.length>2000||!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new WorkspaceError('Record a valid source URL.')}
 if(input.familyId!==undefined)await savedFamily(input.familyId)
 const id=privateRecordId('feedbackSubmission',workspaceNamespace()+':import:'+source+':'+sourceId),client=getOperatorClient()
 const assertSame=(stored:Submission)=>{if(stored.originalText!==originalText||stored.originalDate!==input.originalDate||stored.familyId!==input.familyId||stored.provenance?.attribution!==attribution)throw new WorkspaceError('This source already exists with different original content or family association. Review it without overwriting history.',409);return submissionView(stored)}
 const existing=await client.getDocument<Submission>(id);if(existing)return assertSame(existing)
 const receivedAt=now(),doc={_id:id,_type:'feedbackSubmission',workspace:workspaceNamespace(),...(input.familyId?{familyId:input.familyId}:{}),publicId:'family-story-'+hash(randomUUID()),originalText,displayName,puppyName,originalDate:input.originalDate,receivedAt,state:'private',publicText:originalText,publicDisplayName:displayName,publicPuppyName:puppyName,featured:false,order:0,source:'import',publicationAllowed:input.publicationAllowed===true,provenance:{source,sourceId,...(input.originalUrl?{originalUrl:input.originalUrl}:{}),attribution,permissionNote},history:[{_key:randomUUID(),action:'import',actor,at:receivedAt}]}
 if(input.familyId)await commitFamilyRecords(input.familyId,tx=>tx.createIfNotExists(doc),[id],true);else await client.createIfNotExists(doc)
 return assertSame((await client.getDocument<Submission>(id))!)
}

// Explicit owner authorization is separate from importing and publishing.
// Keep the initial source note unchanged; never label this as platform approval
// or customer-specific written consent.
export async function recordImportedFeedbackPermission(submissionId:string,note:string,actor:string){
 requireFeedback()
 if(actor!=='jeanne'&&actor!=='jason')throw new WorkspaceError('A named FluffyTail owner must record publication authorization.',401)
 const evidence=text(note,2000)
 for(let attempt=0;attempt<3;attempt++){
  const s=await submissionById(submissionId)
  if(s.source!=='import'||!s.provenance)throw new WorkspaceError('This action applies only to imported feedback.',409)
  if(s.publicationAllowed&&s.publicationPermission?.basis==='owner-authorization'&&s.publicationPermission.note===evidence&&s.publicationPermission.actor===actor)return submissionView(s)
  const at=now(),history=[...s.history,{_key:randomUUID(),action:'owner-publication-authorized',actor,at,note:evidence}]
  if(history.length>1000)throw new WorkspaceError('This story history needs administrator review.',409)
  try{
   await getOperatorClient().patch(s._id).ifRevisionId(s._rev).set({publicationAllowed:true,publicationPermission:{basis:'owner-authorization',note:evidence,actor,recordedAt:at},history}).commit({visibility:'sync'})
   return submissionView(await submissionById(submissionId))
  }catch(error){if(!conflict(error)||attempt===2)throw error}
 }
 throw new WorkspaceError('The permission record changed. Refresh and review before retrying.',409)
}
