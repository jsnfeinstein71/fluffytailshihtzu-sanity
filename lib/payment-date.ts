// An externally verified calendar date has no time or timezone to convert.
// Keep that day intact instead of interpreting midnight UTC as the prior day.
export function paymentDateLabel(value?:string){
 if(!value)return ''
 const date=new Date(value)
 if(!Number.isFinite(date.getTime()))return ''
 return date.toLocaleDateString('en-US',/^\d{4}-\d{2}-\d{2}$/.test(value)?{timeZone:'UTC'}:undefined)
}
