import 'server-only'
import type {PaymentRequest} from '@/app/inbox/workspace/email-model'
import type {SavedFamily} from '@/app/inbox/workspace/persistence'
import {liveWorkspaceEnabled} from '@/lib/workspace-mode'
import {getOperatorClient} from './operator-client'
import {privateRecordId} from './private-records'
import {workspaceId,WorkspaceError} from './workspace'

export type ExternalDepositInput={familyId:string;puppyId:string;paymentRequestId:string;reference:string;amountCents:number;paidAt:string;evidence:string;feeCents?:number;fundsStatus:'held'|'unverified'}
export type ExternalPaymentRecord={_id:string;_type:'paymentRecord';workspace:'live-v1';testOnly:false;paymentSource:'external';externalProvider:'venmo';externalReference:string;externalPaidAt:string;externalVerifiedAt:string;externalVerifiedBy:'jeanne'|'jason';externalEvidence:string;processingFeeCents?:number;fundsStatus:'held'|'unverified';paymentStatus:'paid';paymentType:'deposit';amountPaid:number;quotedTotalCents:number;quotedDepositCents:number;totalPaidCents:number;staffFamilyId:string;staffPaymentRequestId:string;puppyId:string;puppySlug:string;puppyName:string;customerEmail:string;customerPhone:string;createdAt:string}
export const externalPaymentId=(reference:string)=>privateRecordId('externalPayment','live-v1:venmo:'+reference)
const plainText=(value:unknown,max:number)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
function verifiedDate(value:string){return /^(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z)$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().startsWith(value.slice(0,10))&&Date.parse(value)<=Date.now()}
function sameReceipt(r:ExternalPaymentRecord,i:ExternalDepositInput){return r._type==='paymentRecord'&&r.workspace==='live-v1'&&r.testOnly===false&&r.paymentSource==='external'&&r.externalProvider==='venmo'&&r.paymentStatus==='paid'&&r.paymentType==='deposit'&&r.staffFamilyId===i.familyId&&r.puppyId===i.puppyId&&r.staffPaymentRequestId===i.paymentRequestId&&r.externalReference===i.reference&&Math.round(r.amountPaid*100)===i.amountCents&&r.externalPaidAt===i.paidAt&&r.externalEvidence===i.evidence&&r.processingFeeCents===i.feeCents&&r.fundsStatus===i.fundsStatus}

// Owner-operated reconciliation only. No endpoint, provider send, charge,
// automatic confirmation, transfer or inventory mutation occurs here.
export async function recordExternalDeposit(input:ExternalDepositInput,actor:'jeanne'|'jason'){
 if(!liveWorkspaceEnabled()||process.env.FLUFFYTAIL_PAYMENT_TEST_WORKSPACE==='1')throw new WorkspaceError('External production deposits must be recorded in the production workspace.',403)
 if(!['jeanne','jason'].includes(actor)||!plainText(input.reference,200)||!plainText(input.evidence,2000)||!Number.isSafeInteger(input.amountCents)||input.amountCents<=0||!verifiedDate(input.paidAt)||!['held','unverified'].includes(input.fundsStatus)||input.feeCents!==undefined&&(!Number.isSafeInteger(input.feeCents)||input.feeCents<0||input.feeCents>input.amountCents))throw new WorkspaceError('A verified amount, payment date, receipt reference and evidence are required.')
 const client=getOperatorClient(),id=externalPaymentId(input.reference),prior=await client.getDocument<ExternalPaymentRecord>(id)
 if(prior){if(!sameReceipt(prior,input))throw new WorkspaceError('This external receipt is already recorded with different details. Review the existing history.',409);return {id,duplicate:true}}
 const [family,request,puppy]=await Promise.all([
  client.getDocument<SavedFamily>(workspaceId(input.familyId)),
  client.getDocument<PaymentRequest&{_rev:string}>(input.paymentRequestId),
  client.getDocument<{_id:string;_type:string;name:string;slug:{current:string};paymentTestScenario?:string}>(input.puppyId),
 ])
 if(!family||family._type!=='staffFamily'||family.workspace!=='live-v1'||family.familyKey!==input.familyId||family.deletionUntil&&Date.parse(family.deletionUntil)>Date.now()||family.profile.paymentTestScenario||family.profile.puppyId!==input.puppyId||!puppy||puppy._type!=='puppy'||puppy.paymentTestScenario||!puppy.slug?.current||!request||request._type!=='staffPaymentRequest'||request._id!==privateRecordId('staffPaymentRequest','live-v1:'+request.requestId)||request.workspace!=='live-v1'||request.testOnly!==false||request.familyId!==input.familyId||request.puppyId!==input.puppyId||request.kind!=='deposit'||request.litterReservationId||request.webhookVerifiedAt||request.externalPaymentId||!Number.isSafeInteger(request.totalCents)||!Number.isSafeInteger(request.depositCents)||request.depositCents<=0||request.totalCents<request.depositCents||input.amountCents>request.totalCents)throw new WorkspaceError('The family, puppy or original deposit request needs reconciliation.',409)
 const paid=await client.fetch<{_id:string}[]>('*[_type == "paymentRecord" && puppySlug == $slug && paymentStatus == "paid"]{_id}',{slug:puppy.slug.current},{cache:'no-store'})
 if(paid.length)throw new WorkspaceError('This puppy already has a recorded payment. Review it before adding an external deposit.',409)
 const requests=await client.fetch<(PaymentRequest&{_rev:string})[]>('*[_type == "staffPaymentRequest" && workspace == "live-v1" && testOnly == false && familyId == $familyId && puppyId == $puppyId && kind == "deposit"][0...101]',{familyId:input.familyId,puppyId:input.puppyId},{cache:'no-store'})
 if(requests.length>100||!requests.some(r=>r._id===request._id)||requests.some(r=>r.webhookVerifiedAt||r.externalPaymentId))throw new WorkspaceError('The existing deposit requests need review before recording this receipt.',409)
 const at=new Date().toISOString(),record:ExternalPaymentRecord={_id:id,_type:'paymentRecord',workspace:'live-v1',testOnly:false,paymentSource:'external',externalProvider:'venmo',externalReference:input.reference,externalPaidAt:input.paidAt,externalVerifiedAt:at,externalVerifiedBy:actor,externalEvidence:input.evidence,...(input.feeCents!==undefined?{processingFeeCents:input.feeCents}:{}),fundsStatus:input.fundsStatus,paymentStatus:'paid',paymentType:'deposit',amountPaid:input.amountCents/100,quotedTotalCents:request.totalCents,quotedDepositCents:request.depositCents,totalPaidCents:input.amountCents,staffFamilyId:family.familyKey,staffPaymentRequestId:request._id,puppyId:puppy._id,puppySlug:puppy.slug.current,puppyName:request.puppyName,customerEmail:family.profile.email,customerPhone:family.profile.phone,createdAt:at}
 let tx=client.transaction().create(record).patch(family._id,p=>p.ifRevisionId(family._rev).set({protectedHistory:true,ownedRecordIds:[...new Set([...(family.ownedRecordIds||[]),id])],'profile.stage':input.amountCents===request.totalCents?'Paid in full':'Deposit recorded','profile.next':input.amountCents===request.totalCents?'Coordinate pickup with Jeanne':'Venmo deposit credited · coordinate remaining balance and pickup'}))
 for(const r of requests)tx=tx.patch(r._id,p=>p.ifRevisionId(r._rev).set({externalPaymentId:id,externalPaymentRecordedAt:at,closedAt:at,closureReason:'external-payment'}))
 try{await tx.commit({visibility:'sync'})}catch(error){if((error as {statusCode?:number}).statusCode===409){const saved=await client.getDocument<ExternalPaymentRecord>(id);if(saved&&sameReceipt(saved,input))return {id,duplicate:true}}throw error}
 return {id,duplicate:false}
}

// Resolve only the existing opaque capability. This also covers an original
// request whose checkout preparation failed before a Stripe session existed.
export async function externalReceiptForIdentifier(identifier:string){
 if(!liveWorkspaceEnabled()||!(/^[a-f0-9]{48}$/.test(identifier)||/^cs_live_[A-Za-z0-9]+$/.test(identifier)))return null
 const client=getOperatorClient(),requests=await client.fetch<PaymentRequest[]>('*[_type == "staffPaymentRequest" && workspace == "live-v1" && testOnly == false && defined(externalPaymentId) && (publicToken == $identifier || checkoutSessionId == $identifier)][0...2]',{identifier},{cache:'no-store'})
 if(!requests.length)return null
 if(requests.length!==1)throw new WorkspaceError('This payment reference needs review.',409)
 const request=requests[0],[ledger,puppy]=await Promise.all([client.getDocument<ExternalPaymentRecord>(request.externalPaymentId!),client.getDocument<{status:string}>(request.puppyId)])
 if(!ledger||ledger._id!==externalPaymentId(ledger.externalReference)||ledger._type!=='paymentRecord'||ledger.workspace!=='live-v1'||ledger.testOnly!==false||ledger.paymentSource!=='external'||ledger.externalProvider!=='venmo'||ledger.paymentStatus!=='paid'||!ledger.externalVerifiedAt||!['jeanne','jason'].includes(ledger.externalVerifiedBy)||ledger.staffFamilyId!==request.familyId||ledger.puppyId!==request.puppyId||ledger.quotedTotalCents!==request.totalCents||ledger.quotedDepositCents!==request.depositCents||request.closureReason!=='external-payment'||!request.closedAt)throw new WorkspaceError('The external deposit record needs review.',409)
 const records=await client.fetch<{amountPaid:number}[]>('*[_type == "paymentRecord" && workspace == "live-v1" && testOnly == false && staffFamilyId == $familyId && puppyId == $puppyId && paymentStatus == "paid"]{amountPaid}',{familyId:request.familyId,puppyId:request.puppyId},{cache:'no-store'})
 const paidCents=records.reduce((sum,r)=>sum+Math.round(r.amountPaid*100),0)
 if(!Number.isSafeInteger(paidCents)||paidCents<Math.round(ledger.amountPaid*100)||paidCents>request.totalCents)throw new WorkspaceError('The recorded balance needs review.',409)
 return {testOnly:false,puppyName:request.puppyName,kind:request.kind,amountCents:Math.round(ledger.amountPaid*100),totalCents:request.totalCents,depositCents:request.depositCents,paidCents,remainingCents:request.totalCents-paidCents,reserved:puppy?.status==='reserved',reservationStatus:puppy?.status,state:'unavailable',checkoutUrl:null,confirmation:'not-scheduled',externalPayment:{provider:'Venmo',amountCents:Math.round(ledger.amountPaid*100),paidAt:ledger.externalPaidAt}}
}
