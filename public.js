const codeForm=document.getElementById("code-form");
codeForm.addEventListener("submit",async e=>{
 e.preventDefault();const msg=document.getElementById("entry-message");msg.textContent="";
 const code=document.getElementById("access-code").value.trim();
 if(!/^\d{4}$/.test(code)){msg.textContent="Skriv en kod med exakt fyra siffror.";return;}
 try{const db=requireBackend();const {data,error}=await db.from("forms").select("id,status,opens_at,closes_at,max_responses,response_count").eq("access_code",code).maybeSingle();
 if(error)throw error;if(!data){msg.textContent="Koden hittades inte. Kontrollera att du skrivit rätt.";return;}
 const now=Date.now();if(data.status!=="published"||(data.opens_at&&new Date(data.opens_at).getTime()>now)||(data.closes_at&&new Date(data.closes_at).getTime()<now)||(data.max_responses&&data.response_count>=data.max_responses)){msg.textContent="Det här formuläret tar inte emot svar just nu.";return;}
 sessionStorage.setItem("igel_form_id",data.id);location.href="form.html";
 }catch(err){msg.textContent=err.message||"Det gick inte att öppna formuläret.";}
});
document.getElementById("access-code").addEventListener("input",e=>{e.target.value=e.target.value.replace(/\D/g,"").slice(0,4)});