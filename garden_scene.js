/* Native Garden scene renderer for Lumen.
   Consumes HOSHI_GARDEN_SCENE_BRIDGE_V1 as a read-only projection.
   Temporal navigation exposes source history without changing archive state. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const CONTRACT = 'HOSHI_GARDEN_SCENE_BRIDGE_V1';
  function el(tag, attrs = {}, text = '') {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
      if (key === 'className') node.className = value;
      else node.setAttribute(key, String(value));
    });
    if (text !== '') node.textContent = text;
    return node;
  }
  function svg(tag, attrs = {}, text = '') {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== '') node.textContent = text;
    return node;
  }
  function normalize(snapshot) {
    if (!snapshot || snapshot.contract !== CONTRACT || snapshot.authority !== 'visualization_only') throw new Error('Unsupported or unauthorised Garden scene projection.');
    if (!snapshot.source || !['backend_live', 'standalone_cache'].includes(snapshot.source.mode)) throw new Error('Garden source mode is missing or unsupported.');
    if (!Array.isArray(snapshot.records)) throw new Error('Garden records must be an array.');
    const records = [], ids = new Set();
    snapshot.records.forEach(record => {
      const ref = record && record.source_ref;
      if (!ref || typeof ref.system !== 'string' || !ref.system.trim() || typeof ref.local_id !== 'string' || !ref.local_id.trim()) throw new Error('Invalid Garden source identity.');
      const key = ref.system + ':' + ref.local_id.trim();
      if (ids.has(key)) throw new Error('Duplicate Garden source identity.');
      ids.add(key);
      records.push({ key, sourceSystem:ref.system, localId:ref.local_id.trim(), label:String(record.label || ref.local_id).slice(0,500), plot:String(record.plot || 'Plot not specified').slice(0,500), stage:String(record.lifecycle_stage || 'unknown').slice(0,80), invariant:String(record.invariant || '').slice(0,2000) });
    });
    const rel = snapshot.relationships || {};
    const relationshipsAvailable = rel.availability === 'available' && Array.isArray(rel.items);
    const relationships = relationshipsAvailable ? rel.items.filter(edge => edge && typeof edge.source_local_id === 'string' && typeof edge.target_local_id === 'string' && ids.has('hoshi-engine:'+edge.source_local_id) && ids.has('hoshi-engine:'+edge.target_local_id)).map(edge => ({
      id:String(edge.relationship_id || ''), source:'hoshi-engine:'+edge.source_local_id, target:'hoshi-engine:'+edge.target_local_id, type:String(edge.relation_type || 'related'), description:String(edge.description || ''), reviewState:String(edge.review_state || 'unreviewed'), evidenceRefs:Array.isArray(edge.evidence_refs) ? edge.evidence_refs.filter(x=>typeof x==='string') : []
    })) : [];
    return { sourceMode:snapshot.source.mode, generatedAt:String(snapshot.source.generated_at || ''), records, relationshipsAvailable, relationships, limitations:Array.isArray(snapshot.limitations)?snapshot.limitations.map(String):[] };
  }
  function mount(root, requestHistory) {
    if (!root) return null;
    root.innerHTML = [
      '<section class="lumen-scene-shell" aria-label="Native Garden visualization">',
      '<div class="lumen-scene-toolbar"><div class="lumen-scene-toolbar-copy"><strong>THE LIVING GARDEN</strong><span id="lumen-scene-source">Waiting for Hoshi archive…</span></div>',
      '<div class="lumen-scene-controls"><label class="lumen-scene-search-label" for="lumen-scene-search">Find a Tree</label><input id="lumen-scene-search" type="search" placeholder="Search subjects or record IDs…" autocomplete="off" />',
      '<div class="lumen-scene-view-switch" role="group" aria-label="Garden view"><button type="button" data-scene-view="canopy" aria-pressed="true">Canopy</button><button type="button" data-scene-view="mycelium" aria-pressed="false" disabled>Mycelium</button></div></div>',
      '<div class="lumen-scene-status" id="lumen-scene-status" role="status" aria-live="polite">Connecting to the Hoshi Garden source.</div>',
      '<div class="lumen-scene-viewport" id="lumen-scene-viewport"><svg id="lumen-scene-svg" viewBox="0 0 1200 360" role="img" aria-label="Garden plots and knowledge trees"><text x="600" y="170" text-anchor="middle" fill="#a7b8aa" font-size="16">Waiting for the Garden archive…</text></svg></div>',
      '<div class="lumen-scene-lower"><section class="lumen-scene-records" aria-label="Garden records"><div class="lumen-scene-section-title">TREES IN THIS VIEW</div><div id="lumen-scene-record-list" class="lumen-scene-record-list"></div></section>',
      '<aside class="lumen-scene-inspector" aria-label="Selected Garden record" aria-live="polite"><div class="lumen-scene-section-title">TREE INSPECTOR</div><div id="lumen-scene-inspector-content" class="lumen-scene-inspector-content"><p>Select a Tree to inspect its source reference and recorded details.</p></div></aside></div>',
      '<p class="lumen-scene-footnote">The Garden is a navigable view of source records. Placement and lifecycle labels do not establish truth, evidence quality, or institutional approval. Historical snapshots document recorded states, not a verdict on truth.</p></section>'
    ].join('');
    const state = {scene:null,query:'',view:'canopy',selected:null,history:[],historyStatus:'not_requested',selectedEvent:-1};
    const source=root.querySelector('#lumen-scene-source'), status=root.querySelector('#lumen-scene-status'), canvas=root.querySelector('#lumen-scene-svg'), list=root.querySelector('#lumen-scene-record-list'), inspector=root.querySelector('#lumen-scene-inspector-content'), myceliumButton=root.querySelector('[data-scene-view="mycelium"]');
    function visibleRecords() {
      if (!state.scene) return [];
      const q=state.query.toLowerCase();
      return state.scene.records.filter(r=>!q||[r.label,r.localId,r.plot,r.invariant].join(' ').toLowerCase().includes(q));
    }
    function selectedRecord(){ return state.scene?.records.find(r=>r.key===state.selected)||null; }
    function renderInspector(){
      const record=selectedRecord(); inspector.replaceChildren();
      if(!record){inspector.appendChild(el('p',{},'Select a Tree to inspect its source reference and recorded details.'));return;}
      inspector.appendChild(el('h3',{},record.label));
      inspector.appendChild(el('p',{className:'lumen-scene-local-ref'},record.sourceSystem+' · '+record.localId));
      const dl=el('dl',{className:'lumen-scene-details'});
      [['Plot',record.plot],['Garden stage',record.stage],['Invariant / description',record.invariant||'Not supplied']].forEach(([k,v])=>{dl.appendChild(el('dt',{},k));dl.appendChild(el('dd',{},v));});
      inspector.appendChild(dl);
      const ask=el('button',{type:'button',className:'lumen-scene-record'},'Ask Lumen about this Tree');
      ask.addEventListener('click',()=>root.dispatchEvent(new CustomEvent('lumen:garden-ask',{bubbles:true,detail:{label:record.label,system:record.sourceSystem,localId:record.localId,plot:record.plot,stage:record.stage,invariant:record.invariant}})));
      inspector.appendChild(ask);
      inspector.appendChild(el('p',{className:'lumen-scene-caveat'},'Hoshi-local source reference; not an asserted LKI record identity. Garden stage is organizational metadata only.'));
      const links=state.scene.relationships.filter(e=>e.source===record.key||e.target===record.key);
      inspector.appendChild(el('p',{className:'lumen-scene-local-ref'},state.scene.relationshipsAvailable?links.length+' explicit relationship(s) in this source snapshot.':'Relationship data unavailable.'));
      inspector.appendChild(el('div',{className:'lumen-scene-timeline-head'},'TREE HISTORY'));
      if(state.historyStatus==='loading') inspector.appendChild(el('p',{className:'lumen-scene-empty'},'Loading recorded growth events…'));
      else if(state.historyStatus==='unavailable') inspector.appendChild(el('p',{className:'lumen-scene-empty'},'Recorded history is unavailable in this session. A standalone cache does not include the live event ledger.'));
      else if(state.historyStatus==='error') inspector.appendChild(el('p',{className:'lumen-scene-empty'},'History could not be read. Try selecting the Tree again.'));
      else if(state.historyStatus==='empty') inspector.appendChild(el('p',{className:'lumen-scene-empty'},'No growth events were returned for this Tree.'));
      else if(state.historyStatus==='available'){
        const events=state.history;
        inspector.appendChild(el('p',{className:'lumen-scene-caveat'},events.length+' append-only event(s), oldest to newest. Select an event to inspect its recorded snapshot.'));
        const nav=el('div',{className:'lumen-scene-event-list','aria-label':'Tree growth events'});
        events.forEach((event,index)=>{
          const button=el('button',{type:'button',className:index===state.selectedEvent?'lumen-scene-event lumen-scene-event-selected':'lumen-scene-event','aria-pressed':String(index===state.selectedEvent)});
          button.appendChild(el('strong',{},String(event.event_type||'event').replaceAll('_',' ')));
          button.appendChild(el('small',{},String(event.created_at||'Time not recorded')+' · '+String(event.actor||'actor unknown')));
          button.addEventListener('click',()=>{state.selectedEvent=index;renderInspector();});
          nav.appendChild(button);
        });
        inspector.appendChild(nav);
        const event=events[state.selectedEvent];
        if(event){
          const snap=event.snapshot&&typeof event.snapshot==='object'?event.snapshot:{};
          const panel=el('div',{className:'lumen-scene-history-detail'});
          panel.appendChild(el('div',{className:'lumen-scene-section-title'},'SELECTED RECORDED MOMENT'));
          panel.appendChild(el('p',{},String(event.rationale||'No rationale recorded.')));
          const fields=Object.entries(snap).filter(([k,v])=>!['framework_id'].includes(k)&&['string','number','boolean'].includes(typeof v)).slice(0,14);
          if(fields.length){const hist=el('dl',{className:'lumen-scene-details'});fields.forEach(([k,v])=>{hist.appendChild(el('dt',{},k.replaceAll('_',' ')));hist.appendChild(el('dd',{},String(v)));});panel.appendChild(hist);}
          panel.appendChild(el('p',{className:'lumen-scene-local-ref'},'SHA-256 snapshot · '+String(event.snapshot_sha256||'not supplied')));
          inspector.appendChild(panel);
        }
        const slider=el('input',{type:'range',min:0,max:Math.max(0,events.length-1),value:Math.max(0,state.selectedEvent),'aria-label':'Navigate Tree history'});
        slider.disabled=events.length<2;
        slider.addEventListener('input',()=>{state.selectedEvent=Number(slider.value);renderInspector();inspector.querySelector('input[aria-label="Navigate Tree history"]')?.focus();});
        inspector.appendChild(el('label',{className:'lumen-scene-timeline-slider'},'Earlier  '+(events.length>1?'— move through recorded moments —':'')+'  Latest'));
        inspector.appendChild(slider);
      }
    }
    function selectRecord(key){
      const changed=state.selected!==key; state.selected=key;
      if(changed){state.history=[];state.selectedEvent=-1;state.historyStatus=state.scene?.sourceMode==='backend_live'?'loading':'unavailable';}
      renderInspector(); render();
      const record=selectedRecord();
      if(record&&changed&&typeof requestHistory==='function') requestHistory(record.localId);
    }
    function render(){
      if(!state.scene)return;
      const records=visibleRecords(),plots=new Map();
      records.forEach(r=>{if(!plots.has(r.plot))plots.set(r.plot,[]);plots.get(r.plot).push(r);});
      const groups=Array.from(plots.entries()),columns=Math.max(1,Math.min(3,groups.length)),rows=Math.max(1,Math.ceil(groups.length/columns)),groupWidth=1160/columns,groupHeight=145+Math.max(1,...groups.map(([,items])=>Math.ceil(items.length/3)))*104,height=Math.max(360,rows*groupHeight+30);
      canvas.setAttribute('viewBox','0 0 1200 '+height);canvas.setAttribute('height',String(height));canvas.replaceChildren();const positions=new Map();
      groups.forEach(([plot,items],gi)=>{const col=gi%columns,row=Math.floor(gi/columns),gx=18+col*groupWidth,gy=15+row*groupHeight;canvas.appendChild(svg('rect',{x:gx,y:gy,width:groupWidth-16,height:groupHeight-12,rx:16,class:'lumen-scene-plot'}));canvas.appendChild(svg('text',{x:gx+18,y:gy+28,class:'lumen-scene-plot-label'},plot));items.forEach((r,i)=>positions.set(r.key,{x:gx+80+(i%3)*((groupWidth-170)/2),y:gy+88+Math.floor(i/3)*104}));});
      if(state.view==='mycelium'&&state.scene.relationshipsAvailable)state.scene.relationships.forEach(edge=>{const a=positions.get(edge.source),b=positions.get(edge.target);if(!a||!b)return;const proposed=['unreviewed','proposed'].includes(edge.reviewState.toLowerCase());canvas.appendChild(svg('path',{d:'M '+a.x+' '+(a.y+12)+' Q '+((a.x+b.x)/2)+' '+(Math.min(a.y,b.y)-28)+' '+b.x+' '+(b.y+12),class:proposed?'lumen-scene-edge lumen-scene-edge-proposed':'lumen-scene-edge'}));});
      records.forEach(r=>{const p=positions.get(r.key),g=svg('g',{class:state.selected===r.key?'lumen-scene-tree lumen-scene-tree-selected':'lumen-scene-tree',tabindex:0,role:'button','aria-label':r.label+', '+r.localId+', '+r.stage});g.appendChild(svg('line',{x1:p.x,y1:p.y+18,x2:p.x,y2:p.y+48,class:'lumen-scene-trunk'}));g.appendChild(svg('path',{d:'M '+p.x+' '+(p.y+48)+' q -10 8 -19 11 M '+p.x+' '+(p.y+48)+' q 10 8 19 11',class:'lumen-scene-roots'}));g.appendChild(svg('path',{d:'M '+p.x+' '+(p.y-25)+' C '+(p.x-9)+' '+(p.y-14)+' '+(p.x-26)+' '+(p.y-5)+' '+(p.x-23)+' '+(p.y+10)+' C '+(p.x-21)+' '+(p.y+25)+' '+(p.x+20)+' '+(p.y+29)+' '+(p.x+24)+' '+(p.y+10)+' C '+(p.x+27)+' '+(p.y-4)+' '+(p.x+8)+' '+(p.y-17)+' '+p.x+' '+(p.y-25)+' Z',class:'lumen-scene-canopy'}));g.appendChild(svg('path',{d:'M '+p.x+' '+(p.y+22)+' Q '+(p.x-4)+' '+p.y+' '+p.x+' '+(p.y-17)+' M '+p.x+' '+(p.y+12)+' Q '+(p.x-12)+' '+(p.y+4)+' '+(p.x-16)+' '+(p.y-3)+' M '+p.x+' '+(p.y+8)+' Q '+(p.x+10)+' '+p.y+' '+(p.x+15)+' '+(p.y-7),class:'lumen-scene-vein'}));g.appendChild(svg('text',{x:p.x,y:p.y+76,class:'lumen-scene-tree-label'},r.label.slice(0,26)));g.appendChild(svg('text',{x:p.x,y:p.y+91,class:'lumen-scene-tree-stage'},r.stage+' · '+r.localId));g.addEventListener('click',()=>selectRecord(r.key));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectRecord(r.key);}});canvas.appendChild(g);});
      list.replaceChildren();records.forEach(r=>{const b=el('button',{type:'button',className:state.selected===r.key?'lumen-scene-record lumen-scene-record-selected':'lumen-scene-record'});b.appendChild(el('strong',{},r.label));b.appendChild(el('small',{},r.localId+' · '+r.stage));b.addEventListener('click',()=>selectRecord(r.key));list.appendChild(b);});
      if(!records.length)list.appendChild(el('p',{className:'lumen-scene-empty'},'No records match this search.'));
      if(state.selected&&!records.some(r=>r.key===state.selected))selectRecord(null);
    }
    root.querySelector('#lumen-scene-search').addEventListener('input',e=>{state.query=e.target.value||'';render();});
    root.querySelectorAll('[data-scene-view]').forEach(button=>button.addEventListener('click',()=>{if(button.disabled)return;state.view=button.dataset.sceneView;root.querySelectorAll('[data-scene-view]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));render();}));
    function setSnapshot(snapshot){
      try{state.scene=normalize(snapshot);source.textContent=state.scene.sourceMode==='backend_live'?'Live Hoshi backend':'Standalone Hoshi cache';status.textContent=state.scene.records.length+' source record(s) · '+(state.scene.relationshipsAvailable?state.scene.relationships.length+' explicit relationship(s) available':'relationship data unavailable in this session');myceliumButton.disabled=!state.scene.relationshipsAvailable;if(!state.scene.relationshipsAvailable&&state.view==='mycelium')state.view='canopy';state.selected=state.scene.records[0]?.key||null;state.history=[];state.historyStatus=state.scene.sourceMode==='backend_live'?'loading':'unavailable';state.selectedEvent=-1;renderInspector();render();const first=selectedRecord();if(first&&state.scene.sourceMode==='backend_live'&&typeof requestHistory==='function')requestHistory(first.localId);return true;}catch(error){setUnavailable(error.message);return false;}
    }
    function setHistory(localId,payload){
      const record=selectedRecord();if(!record||record.localId!==localId)return;
      if(!payload||payload.availability!=='available'||!Array.isArray(payload.events)){state.history=[];state.historyStatus=payload?.reason==='standalone_cache_has_no_history'?'unavailable':'error';}
      else{state.history=payload.events.filter(e=>e&&typeof e==='object'&&e.snapshot&&typeof e.snapshot==='object').sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||'')));state.historyStatus=state.history.length?'available':'empty';state.selectedEvent=state.history.length-1;}
      renderInspector();
    }
    function setUnavailable(message){state.scene=null;state.selected=null;state.history=[];state.historyStatus='not_requested';state.selectedEvent=-1;state.view='canopy';root.querySelectorAll('[data-scene-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sceneView==='canopy')));source.textContent='Garden source unavailable';status.textContent=message||'The Hoshi source has not provided a readable Garden snapshot.';canvas.setAttribute('viewBox','0 0 1200 360');canvas.replaceChildren(svg('text',{x:600,y:170,'text-anchor':'middle',fill:'#a7b8aa','font-size':16},'Open the full Hoshi Garden to explore its standalone interface.'));list.replaceChildren(el('p',{className:'lumen-scene-empty'},'No source records received.'));inspector.replaceChildren(el('p',{},'The native scene will appear when a supported Hoshi snapshot is available.'));myceliumButton.disabled=true;}
    return {setSnapshot,setUnavailable,setHistory};
  }
  function buildLkiScene(snapshot) {
    if (!snapshot || snapshot.contract !== CONTRACT || snapshot.authority !== 'visualization_only') {
      throw new Error('Unsupported or unauthorised Garden scene projection.');
    }
    const source = snapshot.source || {};
    if (typeof source.system !== 'string' || !source.system.trim()) throw new Error('Garden source system is required.');
    if (!['backend_live', 'standalone_cache'].includes(source.mode)) throw new Error('Garden source mode is missing or unsupported.');
    if (typeof source.generated_at !== 'string' || Number.isNaN(Date.parse(source.generated_at))) throw new Error('Garden projection timestamp is invalid.');
    if (!Array.isArray(snapshot.records)) throw new Error('Garden records must be an array.');
    const seen = new Set();
    const sourceKey = source.system.trim();
    const sceneId = 'garden-projection:' + sourceKey + ':' + source.generated_at;
    const provenanceRef = 'projection:' + sceneId;
    const entities = snapshot.records.map(record => {
      const ref = record && record.source_ref;
      if (!ref || ref.system !== sourceKey || typeof ref.local_id !== 'string' || !ref.local_id.trim()) {
        throw new Error('Garden record has an invalid source reference.');
      }
      const localId = ref.local_id.trim();
      const key = sourceKey + ':' + localId;
      if (seen.has(key)) throw new Error('Garden projection contains duplicate source-local identity.');
      seen.add(key);
      return {
        entity_id: key,
        entity_type: 'other',
        label: String(record.label || localId).slice(0, 500),
        description: String(record.invariant || '').slice(0, 2000),
        epistemic_status: 'institutional_record',
        uncertainty: {
          level: 'not_assessed',
          description: 'The Garden source supplies organizational metadata only; no epistemic assessment is inferred.'
        },
        provenance_refs: [provenanceRef],
        geometry: { representation: 'graph_node' },
        domain_data: {
          source_ref: { system: sourceKey, local_id: localId },
          plot: String(record.plot || 'Plot not specified').slice(0, 500),
          lifecycle_stage: String(record.lifecycle_stage || 'unknown').slice(0, 80)
        }
      };
    });
    const relationshipData = snapshot.relationships || {};
    const relationshipAvailability = relationshipData.availability === 'available' && Array.isArray(relationshipData.items)
      ? 'available'
      : (relationshipData.availability === 'unavailable' ? 'unavailable' : 'unknown');
    const relationTypes = new Set(['spatially_adjacent','contains','connected_to','supports','transports','causes','precedes','follows','derived_from','supports_claim','contradicts','depends_on','part_of','associated_with','other']);
    const relations = relationshipAvailability === 'available' ? relationshipData.items.map(edge => {
      if (!edge || typeof edge.source_local_id !== 'string' || typeof edge.target_local_id !== 'string') {
        throw new Error('Garden relationship has invalid endpoints.');
      }
      const from = sourceKey + ':' + edge.source_local_id;
      const to = sourceKey + ':' + edge.target_local_id;
      if (!seen.has(from) || !seen.has(to)) throw new Error('Garden relationship has unresolved endpoint.');
      const relationshipId = String(edge.relationship_id || '');
      if (!relationshipId) throw new Error('Garden relationship identity is missing.');
      const encodedId = Array.from(relationshipId).map(char => char.charCodeAt(0).toString(16).padStart(2, '0')).join('-');
      const type = String(edge.relation_type || 'other');
      return {
        relation_id: 'hoshi-edge:' + encodedId,
        relation_type: relationTypes.has(type) ? type : 'other',
        from_entity: from,
        to_entity: to,
        directed: true,
        epistemic_status: 'unknown',
        provenance_refs: [provenanceRef]
      };
    }) : [];
    const limitations = Array.isArray(snapshot.limitations) ? snapshot.limitations.filter(x => typeof x === 'string') : [];
    limitations.push('Hoshi source-local references are not canonical LKI record identities.');
    limitations.push('Garden lifecycle labels are organizational metadata and do not establish epistemic status, evidence quality, or approval.');
    limitations.push('This scene is a generated visualization projection, not a canonical source artifact.');
    return {
      schema_version: 'LKI_SCENE_V1',
      scene_id: sceneId,
      created_at: source.generated_at,
      title: 'Living Knowledge Garden — ' + sourceKey,
      description: 'Read-only institutional Garden projection from ' + sourceKey + ' (' + source.mode + ').',
      domain: 'lki_garden',
      reality_status: 'institutional_representation',
      spatial_reference: { coordinate_system: 'abstract_graph', units: 'renderer_layout_units' },
      temporal_model: {
        model: 'static',
        time_basis: 'source_time',
        time_origin: source.generated_at,
        notes: 'This is a source snapshot, not a synchronized historical reconstruction.'
      },
      entities,
      relations,
      provenance: [{
        artifact_id: provenanceRef,
        role: 'other',
        artifact_kind: 'other',
        notes: 'Projection-local provenance handle only; not a canonical LKI artifact or record identity.'
      }],
      limitations,
      presentation: {
        scientific: { enabled: true, epistemic_overlay: true, source_inspection: true, uncertainty_visible: true, data_overlay: true },
        immersive: { enabled: false, epistemic_overlay: true, source_inspection: true, uncertainty_visible: true, visual_style: 'botanical-archive' }
      },
      domain_data: {
        source_system: sourceKey,
        source_mode: source.mode,
        source_generated_at: source.generated_at,
        source_local_identity_only: true,
        relationship_availability: relationshipAvailability
      }
    };
  }
  window.LumenGardenScene={mount,normalize,buildLkiScene};
})();