/** Google callback identity for a public, static POC. Not server-side authorization. */
export function readGoogleCredential(token,clientId,expectedNonce,now=Date.now()) {
  if(typeof token!=='string'||token.split('.').length!==3)throw new Error('Google did not return a valid sign-in response.');
  const part=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  let claims;
  try {const bytes=Uint8Array.from(atob(part),c=>c.charCodeAt(0));claims=JSON.parse(new TextDecoder().decode(bytes));}catch{throw new Error('The sign-in response could not be read.');}
  if(!['accounts.google.com','https://accounts.google.com'].includes(claims.iss)||claims.aud!==clientId||typeof claims.sub!=='string'||!claims.sub||!Number.isFinite(claims.exp)||claims.exp*1000<=now||claims.nonce!==expectedNonce)throw new Error('The sign-in response expired or did not match this app. Please try again.');
  // No token/profile logging, cookies, localStorage, sessionStorage or database writes.
  // Decoding/checking claims does not independently verify the JWT signature.
  return {name:typeof claims.given_name==='string'?claims.given_name:(typeof claims.name==='string'?claims.name:'Explorer'),expires:claims.exp*1000};
}
export function makeNonce(){const bytes=crypto.getRandomValues(new Uint8Array(24));return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');}
export function loadGoogleLibrary(){
  if(window.google?.accounts?.id)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.async=true;script.defer=true;
    const timeout=setTimeout(()=>{script.remove();reject(new Error('Google sign-in could not load. Check your connection or browser privacy settings, then retry.'));},15000);
    script.onload=()=>{clearTimeout(timeout);window.google?.accounts?.id?resolve():reject(new Error('Google sign-in is unavailable in this browser.'));};
    script.onerror=()=>{clearTimeout(timeout);script.remove();reject(new Error('Could not connect to Google sign-in. Connect to the internet and retry.'));};
    document.head.append(script);
  });
}
