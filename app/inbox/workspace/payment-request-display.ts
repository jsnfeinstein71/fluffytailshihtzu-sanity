import type {PaymentRequest,OutgoingEmail} from './email-model'

export const paymentRequestExternallyPaid=(request:PaymentRequest)=>!!request.externalPaymentId
export const paymentRequestClosed=(request:PaymentRequest)=>!!request.closedAt||!!request.externalPaymentId||!!request.retiredAccount
export const paymentRequestConfirmed=(request:PaymentRequest)=>request.verifiedPaid===true||!!request.webhookVerifiedAt

// A public token by itself is not a working checkout. Only expose the saved,
// prepared session URL; the server revalidates it again before checkout.
export function paymentRequestReadyUrl(request:PaymentRequest){
 if(paymentRequestClosed(request)||!request.checkoutSessionId||!request.checkoutUrl)return null
 return request.checkoutUrl
}

export function paymentRequestStateLabel(request:PaymentRequest){
 if(paymentRequestExternallyPaid(request))return 'Deposit recorded externally · request closed'
 if(request.retiredAccount)return 'Previous payment account · request closed; history kept'
 if(request.closedAt)return 'Request closed · history kept'
 if(paymentRequestConfirmed(request))return 'Payment confirmed'
 if(['paid','test-paid'].includes(request.paymentVerification||''))return 'Payment processing; confirmation pending'
 if(request.checkoutOutcome==='expired')return 'Link expired'
 if(request.checkoutOutcome==='failed')return 'Payment not completed'
 return paymentRequestReadyUrl(request)?'Awaiting payment':request.checkoutPreparationError?'Link preparation failed · retry this request':'Link preparation incomplete · retry this request'
}

export function paymentRequestDeliveryLabel(request:PaymentRequest,outgoing:OutgoingEmail[]=[]){
 const related=outgoing.filter(message=>message.familyId===request.familyId&&(message.paymentRequestId===request._id||!!request.checkoutUrl&&message.body.includes(request.checkoutUrl)||!!request.publicToken&&message.body.includes('/pay/'+request.publicToken)))
 if(related.some(message=>message.state==='sending'||message.state==='uncertain'))return 'Email outcome needs review · do not resend'
 if(related.some(message=>message.state==='accepted'))return 'Email accepted by Pair · delivery unconfirmed'
 if(related.some(message=>message.state==='failed'))return 'Email was not accepted · draft kept'
 return 'No email send recorded for this request'
}
