/* Homepage behavior only; the candidate shell owns navigation and keyboard routing. */
import {setupIntroSearch} from './intro-profile.js?v=review-100';
import {renderVfxGallery,setupVfxGallery} from './vfx-gallery.js?v=review-117';
import {setupOnlineToolCards} from './online-tool-card.js?v=review-197';
export async function setupHomeInteractions(main,records,{vfxRecords}={}){
 const lead=main.querySelector('.contact-lead');if(lead){lead.textContent=lead.textContent.replace(/\s*If this overlaps with a problem your team is solving, write directly\./,'').trim();}
 await setupOnlineToolCards(main);
 const vfx=main.querySelector('[data-vfx-section]');
 const initialCount=vfxRecords?renderVfxGallery(vfx,vfxRecords,records):undefined;
 setupVfxGallery(vfx,{initialCount,collapsible:!!vfxRecords});
 setupIntroSearch(main,{records});
}
