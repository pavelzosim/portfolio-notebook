export function projectCredits(team,escape){
 if(!team?.length)return '';
 return '<div class="team57">'+team.map(({name,url,role})=>{
  const label=url
   ? '<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(name)+' ↗</a>'
   : '<span>'+escape(name)+'</span>';
  return '<div>'+label+'<small>'+escape(role)+'</small></div>';
 }).join('')+'</div>';
}
