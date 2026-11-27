let formData=null,blocks=[],answers={},step=0,uploadUrls={};
const $=id=>document.getElementById(id);
function show(el){el.classList.remove("hidden")}function hide(el){el.classList.add("hidden")}
function escapeHtml(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function init(){
 try{const db=requireBackend(),id=sessionStorage.getItem("igel_form_id");if(!id)throw Error("Börja på startsidan och ange formulärets kod.");
 const {data,error}=await db.from("forms").select("*").eq("id",id).single();if(error)throw error;formData=data;blocks=data.blocks||[];
 if(data.status!=="published"||(data.opens_at&&new Date(data.opens_at)>new Date())||(data.closes_at&&new Date(data.closes_at)<new Date())||(data.max_responses&&(data.response_count||0)>=data.max_responses))throw Error("Formuläret tar inte emot fler svar.");
 $("public-form-title").textContent=data.title;
 if(data.max_responses){const left=Math.max(0,data.max_responses-(data.response_count||0));$("capacity-info").innerHTML=`<strong>${left} platser kvar</strong><span>${data.response_count||0} av ${data.max_responses} platser är bokade.</span><div class="capacity-bar"><span style="width:${Math.min(100,100*(data.response_count||0)/data.max_responses)}%"></span></div>`;show($("capacity-info"));}
 show($("form-intro"));
 }catch(e){$("form-intro").innerHTML=`<h1>Det gick inte att öppna formuläret</h1><p class="muted">${escapeHtml(e.message)}</p><a href="index.html">Till startsidan</a>`;show($("form-intro"));}
}
function visibleQuestions(){return blocks.filter(b=>b.kind==="question");}
function renderStep(){
 const qs=visibleQuestions();const q=qs[step];if(!q)return;show($("question-stage"));hide($("form-intro"));$("progress-label").textContent=`Fråga ${step+1} av ${qs.length}`;$("progress-fill").style.width=`${(step+1)/qs.length*100}%`;
 $("question-content").innerHTML=`<h2 class="question-title">${escapeHtml(q.label||"Fråga")}${q.required?" *":""}</h2>${q.help?`<p class="muted">${escapeHtml(q.help)}</p>`:""}${renderInput(q)}`;
 $("previous-question").disabled=step===0;$("previous-question").style.opacity=step===0?".35":"1";hide($("next-question"));hide($("submit-form"));show(step===qs.length-1? $("submit-form"):$("next-question"));
}
function renderInput(q){
 const val=answers[q.id]??"",req=q.required?"required":"";
 if(q.type==="text"||q.type==="name"||q.type==="email"||q.type==="phone"||q.type==="number"||q.type==="date"||q.type==="time")return `<div class="question-input"><input id="answer-input" type="${q.type==="name"?"text":q.type==="phone"?"tel":q.type}" value="${escapeHtml(val)}" ${req} ${q.type==="email"?'placeholder="namn@exempel.se"':""}></div>`;
 if(q.type==="long_text")return `<div class="question-input"><textarea id="answer-input" ${req}>${escapeHtml(val)}</textarea></div>`;
 if(q.type==="yesno")return `<div class="option-list"><label><input type="radio" name="answer" value="Ja" ${val==="Ja"?"checked":""}> Ja</label><label><input type="radio" name="answer" value="Nej" ${val==="Nej"?"checked":""}> Nej</label></div>`;
 if(q.type==="choice"||q.type==="dropdown"||q.type==="checkbox"){const opts=(q.options||[]).filter(Boolean);if(q.type==="dropdown")return `<select id="answer-input" ${req}><option value="">Välj…</option>${opts.map(o=>`<option ${val===o?"selected":""}>${escapeHtml(o)}</option>`).join("")}</select>`;return `<div class="option-list">${opts.map(o=>`<label><input type="${q.type==="checkbox"?"checkbox":"radio"}" name="answer" value="${escapeHtml(o)}" ${(Array.isArray(val)?val.includes(o):val===o)?"checked":""}> ${escapeHtml(o)}</label>`).join("")}</div>`;}
 if(q.type==="file")return `<div class="question-input"><input id="answer-input" type="file" multiple ${req}><p class="hint">Välj en eller flera filer.</p></div>`;
 return `<p class="muted">Den här frågetypen stöds inte.</p>`;
}
function collectCurrent(){
 const q=visibleQuestions()[step];let value;
 if(["choice","yesno"].includes(q.type)){value=document.querySelector('input[name="answer"]:checked')?.value||"";}
 else if(q.type==="checkbox"){value=[...document.querySelectorAll('input[name="answer"]:checked')].map(x=>x.value);}
 else if(q.type==="file"){value=[...($("answer-input")?.files||[])];}
 else value=$("answer-input")?.value??"";
 if(q.required&&((Array.isArray(value)&&!value.length)||(!Array.isArray(value)&&!value))){throw Error("Du måste svara på frågan innan du går vidare.");}
 if(q.type==="email"&&value&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))throw Error("Skriv en giltig e-postadress.");
 answers[q.id]=value;
}
$("start-form").addEventListener("click",()=>{step=0;renderStep()});
$("next-question").addEventListener("click",()=>{try{collectCurrent();step++;renderStep()}catch(e){$("question-message").textContent=e.message}});
$("previous-question").addEventListener("click",()=>{try{collectCurrent();step=Math.max(0,step-1);renderStep()}catch(e){$("question-message").textContent=e.message}});
$("submit-form").addEventListener("click",async()=>{
 try{collectCurrent();$("question-message").textContent="Skickar…";const db=requireBackend(),qs=visibleQuestions(),payload={};
 for(const q of qs){let v=answers[q.id];if(Array.isArray(v)&&v.length&&v[0] instanceof File){const paths=[];for(const f of v){const path=`${formData.id}/${crypto.randomUUID()}-${f.name}`;const {error}=await db.storage.from("response-files").upload(path,f);if(error)throw error;paths.push(path);}payload[q.id]=paths;}else payload[q.id]=v;}
 const nameQ=qs.find(q=>q.type==="name");const respondentName=nameQ?payload[nameQ.id]:"Okänt namn";
 const {error}=await db.from("responses").insert({form_id:formData.id,respondent_name:respondentName,answers:payload});if(error)throw error;
 hide($("question-stage"));show($("thank-you"));$("thanks-text").textContent=`Tack för att du har svarat på ${formData.title}!`;
 }catch(e){$("question-message").textContent=e.message||"Det gick inte att skicka svaret.";}
});
init();