'use client'
import {useState} from 'react'
import type {PaymentRequest} from './email-model'
import {paymentRequestConfirmed,paymentRequestReadyUrl} from './payment-request-display'

export default function PaymentRequestLink({request}:{request:PaymentRequest}){
 const [notice,setNotice]=useState(''),url=paymentRequestReadyUrl(request)
 if(!url)return null
 async function copy(){try{await navigator.clipboard.writeText(url!);setNotice('Payment link copied. Nothing was sent.')}catch{setNotice('Copy is unavailable. Open the request and copy its address.')}}
 return <><div className="ops-payment-link-actions"><a className="ops-button secondary" href={url} target="_blank" rel="noopener noreferrer">{paymentRequestConfirmed(request)?'View confirmation':'Open payment request'} ↗</a><button type="button" className="ops-button secondary" onClick={()=>void copy()}>Copy link</button></div>{notice?<small role="status">{notice}</small>:null}</>
}
