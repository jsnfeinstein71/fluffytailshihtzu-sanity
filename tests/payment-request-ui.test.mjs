import './register-typescript.mjs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
const {default:AddToMessage}=await import('../app/inbox/workspace/AddToMessage.tsx')
const {default:Payments}=await import('../app/inbox/workspace/TestPayments.tsx')
const {default:Composer}=await import('../app/inbox/workspace/EmailComposer.tsx')
const {default:Customer}=await import('../app/pay/CustomerTestPayment.tsx')
const {families,puppies}=await import('../app/inbox/workspace/model.ts')
const {paymentRequestReadyUrl,paymentRequestStateLabel,paymentRequestDeliveryLabel}=await import('../app/inbox/workspace/payment-request-display.ts')
const {paymentDateLabel}=await import('../lib/payment-date.ts')
const family={...families[0],puppyId:puppies[1].id,records:[]}
const request={_id:'existing',familyId:family.id,puppyId:family.puppyId,puppyName:'Clover — fictional',kind:'deposit',amountCents:40000,totalCents:160000,depositCents:40000,paidCents:0,testOnly:true,publicToken:'a'.repeat(48),createdAt:'2026-11-29T17:00:00Z',expiresAt:'2026-11-29T18:00:00Z'}
const value={subject:'A personal reply',body:'It was lovely to meet you. Your puppy photo is attached.',paymentRequestId:null,replyToId:'incoming',attachmentIds:[]}
const ready={...request,checkoutSessionId:'cs_test_existing',checkoutUrl:'https://preview.example.test/pay/'+request.publicToken}
const email=requests=>({entries:{[family.id]:{value,base:value,revision:'one'}},data:{paymentRequests:requests,inventory:[puppies[1]],attachmentLibrary:[],messages:[],outgoing:[],capabilities:{canDispatch:true}},busy:false})
const render=(Component,props)=>renderToStaticMarkup(React.createElement(Component,props))

test('verified calendar payment date stays November 29 in UTC and Chicago',()=>{
 const previous=process.env.TZ
 try{for(const zone of ['UTC','America/Chicago']){process.env.TZ=zone;assert.equal(paymentDateLabel('2026-11-29'),'11/29/2026')}}finally{if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous}
 assert.equal(paymentDateLabel(undefined),'');assert.equal(paymentDateLabel('invalid'),'')
})

test('unprepared token cannot appear as a payable link; same request is recoverable and visibly incomplete',()=>{
 const incomplete={...request,checkoutUrl:ready.checkoutUrl,checkoutPreparationError:'Checkout could not be prepared. Your saved request is kept.'}
 assert.equal(paymentRequestReadyUrl(incomplete),null)
 assert.match(paymentRequestStateLabel(incomplete),/preparation failed/)
 const html=render(Payments,{family,email:email([incomplete])})
 assert.match(html,/Prepare existing payment link/);assert.match(html,/retry this request/)
 assert.doesNotMatch(html,/href="https:\/\/preview.example.test\/pay/)
 assert.doesNotMatch(html,/Awaiting payment<|Open payment request|Copy link/)
 const attached={...value,paymentRequestId:request._id},compose=email([incomplete]);compose.entries[family.id]={value:attached,base:attached,revision:'one'}
 const editor=render(Composer,{family,email:compose,detailsTarget:null})
 assert.match(editor,/This payment link is not ready/);assert.match(editor,/<button[^>]*disabled=""[^>]*>Send email/);assert(editor.includes(value.body))
})

test('existing prepared request has Open and Copy in the composer without sending or replacing the personal reply',()=>{
 const html=render(AddToMessage,{family,email:email([ready]),channel:'Email',onPayment(){throw Error('Rendering cannot send or prepare')}})
 assert.match(html,/aria-label="Current payment request"/);assert.match(html,/Open payment request/);assert.match(html,/Copy link/);assert.match(html,/Add this request to email/)
 assert(html.includes(ready.checkoutUrl));assert.match(html,/Nothing is sent until you choose Send/)
 assert.equal(value.body,'It was lovely to meet you. Your puppy photo is attached.')
 const history=render(Payments,{family,email:email([ready])});assert.match(history,/<details open=""><summary>Payment requests/)
})

test('request status never equates preparation or provider acceptance with delivery',()=>{
 assert.equal(paymentRequestDeliveryLabel(ready,[]),'No email send recorded for this request')
 const plain={familyId:family.id,body:'Deposit request',state:'accepted',paymentRequestId:null}
 assert.equal(paymentRequestDeliveryLabel(ready,[plain]),'No email send recorded for this request')
 const link={...plain,body:ready.checkoutUrl}
 assert.match(paymentRequestDeliveryLabel(request,[link]),/accepted by Pair · delivery unconfirmed/)
 assert.match(paymentRequestDeliveryLabel(ready,[{...link,state:'failed'}]),/not accepted/)
 assert.match(paymentRequestDeliveryLabel(ready,[link,{...link,state:'uncertain'}]),/do not resend/)
})

test('externally paid closed request cannot be sent, reopened or misrepresented as Stripe confirmation',()=>{
 const closed={...ready,externalPaymentId:'private.external.example',externalPaymentRecordedAt:'2026-11-29T21:30:00Z',closedAt:'2026-11-29T21:30:00Z',closureReason:'external-payment'}
 assert.equal(paymentRequestReadyUrl(closed),null)
 const draft={...value,paymentRequestId:closed._id},data=email([closed]);data.entries[family.id]={value:draft,base:draft,revision:'two'}
 const html=render(Composer,{family,email:data,detailsTarget:null})
 assert.match(html,/Recorded through Venmo/);assert.match(html,/Remove closed request/);assert.match(html,/deposit is recorded through Venmo/);assert.match(html,/<button[^>]*disabled=""[^>]*>Send email/)
 assert.doesNotMatch(html,/Use payment-confirmation link|Preview formatted email/);assert(html.includes(value.body))
 const history=render(Payments,{family,email:data});assert.match(history,/request closed/);assert.doesNotMatch(history,/Open payment request|Copy link|Prepare existing/)
})

test('external payment display credits gross payment while keeping fees and hold separate',()=>{
 const paid={...family,records:[{paymentStatus:'paid',paymentType:'deposit',amountPaid:400,paymentSource:'external',externalProvider:'venmo',externalPaidAt:'2026-11-29T21:30:00Z',processingFeeCents:770,fundsStatus:'held',testOnly:false,workspace:'live-v1'}]}
 const html=render(Payments,{family:paid,email:email([])})
 assert.match(html,/Deposit · \$400.00/);assert.match(html,/Venmo deposit recorded/);assert.match(html,/Provider fee: \$7.70/);assert.match(html,/not deducted from customer credit/);assert.match(html,/Funds held by Venmo · not available yet/);assert.doesNotMatch(html,/Open in Stripe|Live payment confirmed/)
})

test('old customer deposit page presents external credit with no checkout and no Stripe delivery claim',()=>{
 const receipt={testOnly:false,state:'unavailable',puppyName:'Clover — fictional',kind:'deposit',amountCents:40000,totalCents:160000,depositCents:40000,paidCents:40000,remainingCents:120000,reserved:true,checkoutUrl:null,confirmation:'not-scheduled',externalPayment:{provider:'Venmo',amountCents:40000,paidAt:'2026-11-29T21:30:00Z'}}
 const html=render(Customer,{token:request.publicToken,initial:receipt,error:'',canceled:false,testOnly:false})
 assert.match(html,/Your deposit is recorded/);assert.match(html,/Paid through Venmo/);assert.match(html,/No additional deposit is due/);assert.match(html,/\$1,200.00/);assert.match(html,/Your puppy is reserved/)
 assert.doesNotMatch(html,/Continue to secure|Confirming your payment|email confirmation|available funds|TEST/)
})
