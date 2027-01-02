import {projectAfterword} from './related-records.js?v=review-389';
import {renderFigures,connectFigures} from './project-figures.js?v=review-376';
import {renderProjector,connectProjector} from './projector.js?v=review-366';
// Only the project record supplies the geometry and editorial copy.
export function renderDrawings(root, illustrations) {
 for(const figure of root.querySelectorAll('figure[data-illustration]')){
  const key=figure.dataset.illustration;
  const {name,detail,description,view,paths}=illustrations[key];
  if(figure.dataset.format==='trophy'){
   const trophy=document.createElementNS('http://www.w3.org/2000/svg','svg');
   trophy.setAttribute('viewBox',view);
   trophy.setAttribute('role','img');
   trophy.setAttribute('aria-label',name);
   trophy.innerHTML=paths;
   figure.replaceChildren(trophy);
   continue;
  }
  figure.classList.add('project-drawing');
  figure.innerHTML='<div class="drawing-field"><svg role="img" preserveAspectRatio="xMidYMid meet"></svg></div><figcaption><span class="drawing-name"></span></figcaption>';
  const svg=figure.querySelector('svg');
  svg.setAttribute('viewBox',view);
  svg.setAttribute('aria-label',description);
  svg.innerHTML=paths;
  figure.querySelector('.drawing-name').textContent=name;
  for(const part of detail.split(' · ')){
   const line=document.createElement('span');
   line.className='drawing-detail';
   line.textContent=part;
   figure.querySelector('figcaption').append(line);
  }
 }
}

export function projectGuide({recommendations,escape,main,outline,section,heading,illustrations,opening,gallery,figures}){
 const tokens=getComputedStyle(document.documentElement);
 const value=name=>tokens.getPropertyValue('--'+name).trim();
 const field='<div class="drawing-field"></div>';
 const examples=Object.keys(illustrations).map(key=>'<figure data-illustration="'+key+'"></figure>').join('');
 main.innerHTML=heading('Project illustrations and galleries','Projects / Style Guide','Technical illustrations for project articles. The examples below use the same records and component as NASA First Woman.')+
 section('drawings','01 / Illustration set',`<div class="drawing-examples">${examples}</div>
 <a href="?page=project&amp;slug=nasa-first-woman#artwork">View in NASA First Woman →</a>`)+
 section('construction','02 / Drawing field',`<div class="drawing-examples">
 <figure class="project-drawing">${field}<figcaption>Grid and corner dots</figcaption></figure>
 <figure data-illustration="hatch" data-layer="line"></figure>
 <figure data-illustration="hatch"></figure></div>
 <p>Standalone fields are up to ${value('drawing-size')} wide. In subsection openings, use the available column width and let the copy set the height. Preserve the SVG proportions.</p>
 <p>Use one continuous background behind the subject and caption. Use the paper colour, a faint ${value('drawing-grid')} square grid and four small registration dots at the corners. Keep these marks outside the artwork. Use dashed axes only when they explain alignment or symmetry.</p>
 <p>Use a single ${value('drawing-stroke')} stroke in ${value('drawing-ink')} with round joins and caps. Stroke weight stays constant when the drawing scales. Leave surfaces open and remove details that merge at display size.</p>`)+
 section('labels','03 / Labels and descriptions',`<p>Give the drawing two thirds of the field and the caption one third. For standalone figures, anchor the caption at bottom right with a ${value('drawing-caption-gap')} inset. Left-align the text. On narrow screens centre the caption below the drawing inside the same grid. Use ${value('font')} at ${value('project-caption')} for the name and description.</p>
 <p>First line · Omit the index. Use a short uppercase subject name in semibold with ${value('drawing-tracking')} tracking.</p>
 <p>Description · Use regular sentence case in ${value('drawing-muted')}. Identify the view, function or one useful measurement. Keep text outside the SVG.</p>
 <p>Accessible description · Describe what the drawing shows and the detail a reader should notice. For example, “${illustrations.orion.description}”</p>`)+
 section('placement','04 / Subsection openings',`<p>Introduce a subject with one small drawing when its shape helps explain the opening paragraph. Keep it beside the numbered heading and introduction.</p>
 ${opening.outerHTML}
 <p>Keep the heading and first paragraph together in the left eight columns. In the right four columns, fit the drawing and its side caption to the height of the copy. Use a faint dashed grid with four corner crosses for these openings. Centre the left-aligned caption vertically beside the subject on wide screens. The drawing must never push the gallery down on desktop. The divider ends with this introduction. Use the same reading direction for adjacent subsections.</p>
 <p>Start a separate full-width gallery, image or video below both columns. Place the palette under the gallery so it stays with the active frame. Use the article body font, line height and paragraph spacing throughout. On narrow screens stack the heading, text, drawing and media in that order.</p>
 <h3>H4 subheadings</h3>
 <p>In every project, place the first paragraph directly after its H4. Line height alone separates the two. Use the shared subsection gap (${value('project-subheading-gap')}) and preserve spacing before the heading and between paragraphs.</p>
 <div class="project-body"><h4>Screen space</h4><p>The app controls stay in the same place on the phone as you move through the scene.</p></div>
 <a href="?page=project&amp;slug=nasa-first-woman#exterior">See sections 02.01 and 02.02 →</a>`)+
 section('gallery','05 / Project gallery',`<p>Place a separate full-width 16:9 projection below the introduction. Fit the complete image inside the frame. Keep captions, controls and data at a stable height while switching frames.</p>
 <div data-projector="example"></div>
 <p>Use one image for a single view. For two or more views use the shared projector. Show up to ten mounts at once. Longer sets keep continuous numbering across groups. Thematic tabs retain independent positions.</p>
 <p>For three to five frames, use a 70/30 split for slides and optional data. Alternatives are 65/35 and 75/25. Stack on narrow screens. Choose up to five labelled colours, three technical rows, three lines of notes or measured luminance. Omit the panel when data is unavailable.</p>
 <p>A red dot and number mark the active slide. Hover or focus restores the colour of inactive thumbnails. Use the soft film gate by default. Allow manual navigation by thumbnail, arrows or swipe. Use a 150 ms exit, 100 ms alignment and 200 ms entry. Skip the exchange for reduced motion. Never autoplay.</p>`)+
 section('figures','06 / Media components — static figures',`<h3>Single figure</h3>
 <p>Show the complete image in its original colours and proportions on the page. Place the title above the image using the same ruled heading as a collection. Omit the archive identifier and bottom caption. Keep the image free of frames, overlays and hover effects.</p>
 <figure data-archive="solar"></figure>
 <h3>Figure collection · Precision Matrix</h3>
 <p>Place the collection title above the grid in uppercase using the shared label style, with a short rule on the left and a flexible rule on the right. Omit the PZ / FIG reference for collections. Keep a red two-digit index and a neutral title below each image. Keep the numbering stable when the grid reflows.</p>
 <figure data-archive="cupola"></figure>
 <h3>Approved geometry</h3>
 <p>Use ${value('archive-gap')} gutters. Centre ${value('archive-cross-size')} crosses with a ${value('archive-cross-stroke')} stroke only between rows at shared corners of occupied cells. Leave the top and bottom edges clear. Single rows have no crosses. Use the muted drawing colour.</p>
 <h3>Implementation choices</h3>
 <p>Use the project caption scale (${value('project-caption')}) for individual captions inside collections. The available width determines the column count, with thresholds at 400, 640 and 880 CSS pixels. Default to three columns and allow up to four. Reserve the intrinsic proportions of each asset before it loads.</p>`)+
 section('usage','07 / Use in projects',`<p>Use this component for static technical illustrations. Keep interface icons, interactive plots and animated scenes in their own components.</p>
 <p>Define the subject, view, description and SVG geometry in the project record. Shared values live in tokens.css. The component in project-drawings.js and components.css places the background, artwork and caption.</p>
 <a href="?page=components#project-layout">← Project grid, typography and spacing</a>`)+
 section('related-projects','08 / Related projects',`<p>Place Related projects after EOF with an unnumbered heading. Use two equal columns and stack the cards when the content width is 780 px or less.</p>
 <p>Give every card the same thin neutral border on all four sides. Keep the preview on the left and the project ID, title, summary and open arrow on the right. Use one keyboard-accessible link per card. Never colour a border by position or project.</p>
 ${projectAfterword(recommendations,escape).body.join('')}`);
 renderFigures(main,figures);
 connectFigures(main);
 renderDrawings(main,illustrations);
 const sample=main.querySelector('[data-projector="example"]');
 renderProjector(sample,gallery);
 connectProjector(sample);
 const line=main.querySelector('[data-layer="line"]');
 line.querySelector('figcaption').textContent='Linework';
 outline('PROJECTS.md',[['#drawings','Illustration set'],['#construction','Drawing field'],['#labels','Labels and descriptions'],['#placement','Subsection openings'],['#gallery','Project gallery'],['#figures','Media components'],['#usage','Use in projects'],['#related-projects','Related projects']],1);
}