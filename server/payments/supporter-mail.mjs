import {SUPPORTER_SELLER} from '../../public/game/platform/supporter-withdrawal.mjs';

export function supporterMailConfigured(env){
 return Boolean(env('SUPPORTER_RESEND_API_KEY')&&env('SUPPORTER_MAIL_FROM'));
}

export async function sendSupporterMail({env,fetcher,recipient,subject,body,reference,kind}){
 const response=await fetcher('https://api.resend.com/emails',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
  headers:{Authorization:'Bearer '+env('SUPPORTER_RESEND_API_KEY'),'Content-Type':'application/json',
   'Idempotency-Key':'memex-supporter-'+kind+'-'+reference},
  body:JSON.stringify({from:env('SUPPORTER_MAIL_FROM'),to:[recipient],reply_to:SUPPORTER_SELLER.email,
   ...(kind==='withdrawal'?{bcc:[SUPPORTER_SELLER.email]}:{}),subject,text:body})
 });
 if(!response.ok)throw new Error('Supporter confirmation email could not be sent.');
}
