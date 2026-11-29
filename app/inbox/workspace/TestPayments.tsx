'use client'
import {useState} from 'react'
import {money,type Family} from './model'
import {paymentRecordLabel,stripeTransactionLink} from '@/lib/staff-payment-display'
import {paymentDateLabel} from '@/lib/payment-date'
import type {EmailWorkspace} from './useEmailWorkspace'
import PaymentRequestLink from './PaymentRequestLink'
import {paymentRequestClosed,paymentRequestConfirmed,paymentRequestReadyUrl,paymentRequestStateLabel,paymentRequestDeliveryLabel} from './payment-request-display'

export default function TestPayments({family,email}:{family:Family;email:EmailWorkspace}){
 const [notice,setNotice]=useState('')
 const requests=(email.data?.paymentRequests||[]).filter(r=>r.familyId===family.id).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))
 return <section className="ops-email-options ops-payment-history" aria-label="Payment history">
  <h3>Payment history</h3>
  {family.records.length?<ul>{family.records.map((record,index)=><li key={index}><strong>{record.paymentType==='deposit'?'Deposit':record.paymentType==='balance'?'Final payment':'Payment'} · {money(Math.round(record.amountPaid*100))}</strong><span>{paymentRecordLabel(record)}{record.externalPaidAt||record.createdAt?` · ${paymentDateLabel(record.externalPaidAt||record.createdAt)}`:''}</span>{record.paymentSource==='external'?<><span>Full payment credited to the family.</span><span>{typeof record.processingFeeCents==='number'?`Provider fee: ${money(record.processingFeeCents)} · business cost, not deducted from customer credit`:'Provider fee: not yet verified'}</span><span>{record.fundsStatus==='held'?'Funds held by Venmo · not available yet':'Funds availability not verified'}</span></>:null}{stripeTransactionLink(record)?<a href={stripeTransactionLink(record)!} target="_blank" rel="noopener noreferrer">Open in Stripe &#8599;</a>:null}</li>)}</ul>:<p>No confirmed payments yet.</p>}
  <p>Customer payment credit is separate from processing fees and available funds. Bank transfers are separate from payment confirmation.</p>
  {requests.length?<details open><summary>Payment requests</summary>{requests.map(request=><article key={request._id}>
   <strong>{request.kind==='deposit'?'Deposit':'Final payment'} · {money(request.amountCents)}</strong>
   <p>{paymentRequestStateLabel(request)}</p>
   {request.checkoutPreparationError&&!paymentRequestClosed(request)?<p className="ops-error">{request.checkoutPreparationError}</p>:null}
   <p className="ops-draft-note">{paymentRequestDeliveryLabel(request,email.data?.outgoing)}</p>
   <PaymentRequestLink request={request}/>
   {!paymentRequestReadyUrl(request)&&!paymentRequestClosed(request)&&!paymentRequestConfirmed(request)&&!request.checkoutOutcome?<button type="button" className="ops-button secondary" disabled={email.busy} onClick={async()=>{
    setNotice('Preparing this existing request. Nothing is sent.')
    const result=await email.checkout(family.id,request._id)
    const prepared=result?.paymentRequests.find(p=>p._id===request._id)
    setNotice(prepared&&paymentRequestReadyUrl(prepared)?'Existing payment link is ready. Open or copy it below.':'Link preparation could not be confirmed. The same request is kept; see the explanation below.')
   }}>Prepare existing payment link</button>:null}
  </article>)}</details>:null}
  {notice?<p role="status">{notice}</p>:null}
  {email.error?<p className="ops-error" role="alert">{email.error}</p>:null}
 </section>
}
