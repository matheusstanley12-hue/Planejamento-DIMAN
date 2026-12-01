/* ============================================================
   PLANEJAMENTO DIMAN-BHZ — Core: Database Layer
   ============================================================ */

window.DB = (() => {
  try {
  const SUPABASE_URL = 'https://umsozbjpfmxvhwycjjkr.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_NGJvPtMUdiDGCnK5qRroYg_7_wPqZiH';
  let supabaseClient = null;
  if (window.supabase) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }

  const KEYS = {
    equipment: 'diman_equipment',
    tasks: 'diman_tasks',
    parts: 'diman_parts',
    workforce: 'diman_workforce',
    timesheets: 'diman_timesheets',
    replannings: 'diman_replannings',
    restrictions: 'diman_restrictions',
    costs: 'diman_costs',
    lessons: 'diman_lessons',
    notifications: 'diman_notifications',
    kpiCache: 'diman_kpi_cache',
    settings: 'diman_settings',
    solicitacoes: 'diman_solicitacoes',
    users: 'diman_users',
    audit: 'diman_audit',
    manuals: 'diman_manuals',
    manualFolders: 'diman_manual_folders',
    meetingTasks: 'diman_meeting_tasks',
    followupTasks: 'diman_followup_tasks',
    vacations: 'diman_vacations',
    assets: 'diman_assets',
    actionPlans: 'diman_action_plans',
    checklists: 'diman_checklists'
  };

  const SCOPED_KEYS = new Set([
    KEYS.equipment,
    KEYS.tasks,
    KEYS.parts,
    KEYS.workforce,
    KEYS.timesheets,
    KEYS.replannings,
    KEYS.restrictions,
    KEYS.costs,
    KEYS.lessons,
    KEYS.notifications,
    KEYS.solicitacoes,
    KEYS.manuals,
    KEYS.manualFolders,
    KEYS.meetingTasks,
    KEYS.followupTasks,
    KEYS.vacations,
    KEYS.assets,
    KEYS.actionPlans,
    KEYS.checklists
  ]);

  function hasActiveSession() {
    try { return !!sessionStorage.getItem('diman_session'); }
    catch (e) { return false; }
  }

  function getCurrentEmpresa() {
    try {
      if (window.Auth && typeof window.Auth.getEmpresa === 'function') {
        return window.Auth.getEmpresa();
      }
      const raw = sessionStorage.getItem('diman_session');
      if (raw) {
        const s = JSON.parse(raw);
        if (s) {
          const normMat = String(s.matricula || '').trim().replace(/^0+/, '');
          if (normMat === '2701') return 'REDE';
          if (s.empresa && String(s.empresa).trim()) return String(s.empresa).trim().toUpperCase();
          if (s.email && String(s.email).toLowerCase().includes('@redeengenharia')) return 'REDE';
        }
      }
    } catch (e) {}
    return 'GEOSOL';
  }

  function getItemEmpresa(item) {
    if (item && item.empresa && String(item.empresa).trim()) {
      return String(item.empresa).trim().toUpperCase();
    }
    return 'GEOSOL';
  }

  window.GlobalEqFilter = '';
  function setGlobalEqFilter(id) {
    window.GlobalEqFilter = id;
    const selectEl = document.getElementById('global-eq-select');
    if (selectEl) {
      selectEl.value = id;
    }
    if (window.Router) {
      const current = window.Router.getCurrent();
      if (current) window.Router.navigate(current, { force: true });
    }
  }
  window.setGlobalEqFilter = setGlobalEqFilter;

  function now() { return new Date().toISOString(); }

  // Clean up any corrupted backups that may be consuming quota
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.includes('_corrupted_')) {
        localStorage.removeItem(k);
        i--;
      }
    }
  } catch(e) {}

  function stripLargeFields(collection, arr) {
    if (collection !== KEYS.tasks) return arr;
    return arr.map(t => {
       if (t && t.status === 'Concluída' && t.updatedAt) {
          const diffDays = (new Date() - new Date(t.updatedAt)) / (1000 * 60 * 60 * 24);
          if (diffDays > 3) { // Remove photos from tasks completed more than 3 days ago locally to save memory
             if (t.fotoComprovacao || (t.anexos && t.anexos.length)) {
                const copy = { ...t };
                delete copy.fotoComprovacao;
                delete copy.anexos;
                return copy;
             }
          }
       }
       return t;
    });
  }

  const INITIAL_DATA = {
    [KEYS.equipment]: [],
    [KEYS.tasks]: [],
    [KEYS.restrictions]: [],
    [KEYS.parts]: [],
    [KEYS.kpiCache]: {},
    [KEYS.solicitacoes]: [],
    [KEYS.workforce]: [
      { id: 'wf-6934', matricula: '6934', nome: 'EDSON GOMES DE ALMEIDA', funcao: 'Mecânico', disciplina: 'Subconjunto', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-11275', matricula: '11275', nome: 'FABRICIO DE ASSIS MOREIRA DA S', funcao: 'Mecânico de poços', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-13794', matricula: '13794', nome: 'THIAGO HENRIQUE SANTOS MEDEIRO', funcao: 'Mecânico', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-14147', matricula: '14147', nome: 'IGOR FERREIRA DA SILVA', funcao: 'Mecânico', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-14408', matricula: '14408', nome: 'ERICK SOUZA SANTOS', funcao: 'Mecânico', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-15229', matricula: '15229', nome: 'IGOR CESAR MAGALHAES', funcao: 'Mecânico', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-16013', matricula: '16013', nome: 'FELIPE DANIEL MOREIRA DE OLIVE', funcao: 'Mecânico', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-16336', matricula: '16336', nome: 'AISES DE OLIVEIRA', funcao: 'Mecânico', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-16388', matricula: '16388', nome: 'PEDRO HENRIQUE ARAUJO RAICHARD', funcao: 'Mecânico', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-16505', matricula: '16505', nome: 'LEONARDO ALVES', funcao: 'Mecânico de poços', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-16538', matricula: '16538', nome: 'LUIZ FERNANDO FIGUEIREDO DE SO', funcao: 'Mecânico', disciplina: 'Subconjunto', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17265', matricula: '17265', nome: 'KAIO FERNANDO RODRIGUES BRAGA', funcao: 'Mecânico', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17634', matricula: '17634', nome: 'ARAMYS EVERTON COSTA', funcao: 'Mecânico de poços', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-5203', matricula: '5203', nome: 'SEBASTIAO VIEIRA DA SILVA', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-7330', matricula: '7330', nome: 'DECIRLEI DO CARMO JOSE', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-10262', matricula: '10262', nome: 'RAIMUNDO FELIX DE MORAIS', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-12216', matricula: '12216', nome: 'KAIO OLIVEIRA PRATES', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-12382', matricula: '12382', nome: 'SEBASTIAO FERNANDES DA PAIXAO', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-12732', matricula: '12732', nome: 'GILBERTO GONCALVES DE SOUZA', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-14587', matricula: '14587', nome: 'JUAREZ GONCALVES DE SOUZA JUNI', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-14856', matricula: '14856', nome: 'FLAVIO SANTOS CONSTANCIO', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-15681', matricula: '15681', nome: 'MARCELO FERREIRA MATOS', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-16210', matricula: '16210', nome: 'DANIEL NUNES DE OLIVEIRA', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17252', matricula: '17252', nome: 'PAULO ROBERTO CHAVES', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17485', matricula: '17485', nome: 'KAYKY RYCHARD VICENTE SANTOS', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17531', matricula: '17531', nome: 'LEONARDO SOARES CAMPOLINA', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17707', matricula: '17707', nome: 'ALLYSON SANTOS SILVA', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17726', matricula: '17726', nome: 'ANDERSON MARLEY MARQUES DE SAN', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-15032', matricula: '15032', nome: 'KEVIN OLIVEIRA PRATES', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-15688', matricula: '15688', nome: 'CARLIOFRANQUE NASCIMENTO MIRA', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-16832', matricula: '16832', nome: 'CRISTIANO MARTINS FELIPE', funcao: 'Soldador', disciplina: 'Caldeiraria', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17743', matricula: '17743', nome: 'LEOMARCIO NUNES', funcao: 'Torneiro', disciplina: 'Usinagem', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17573', matricula: '17573', nome: 'PEDRO HENRIQUE PEREIRA CRISPIM', funcao: 'Torneiro', disciplina: 'Usinagem', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-11502', matricula: '11502', nome: 'WEBER FIDELIX', funcao: 'Fresador', disciplina: 'Usinagem', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-15990', matricula: '15990', nome: 'NATAN AUGUSTO DE MORAIS', funcao: 'Fresador', disciplina: 'Usinagem', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-18129', matricula: '18129', nome: 'MARCOS ANTONIO PENA', funcao: 'Fresador', disciplina: 'Usinagem', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17216', matricula: '17216', nome: 'DANIEL HENRIQUE MALTA RAIMUNDO', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17360', matricula: '17360', nome: 'DANIEL HENRIQUE RODRIGUES DE D', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17406', matricula: '17406', nome: 'KEZIA VICTORIA DA SILVA', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17483', matricula: '17483', nome: 'GABRIEL BATISTA CARVALHAIS ROD', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17484', matricula: '17484', nome: 'LAYSSA LOURENCA DA SILVA SANTO', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17526', matricula: '17526', nome: 'GABRIEL HENRIQUE RODRIGUES DIA', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17528', matricula: '17528', nome: 'SAMUEL VITOR ALEIXO CARVALHO', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17572', matricula: '17572', nome: 'RICHARD AUGUSTO GONCALVES SILV', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17690', matricula: '17690', nome: 'KAIQUE SACRAMENTO DA SILVA OLI', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17720', matricula: '17720', nome: 'VICTOR HUGO CARVALHO DE MORAIS', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17752', matricula: '17752', nome: 'DANIEL ALONSO GOMES', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17895', matricula: '17895', nome: 'LUANA VANESSA SANTOS DO CARMO', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-17952', matricula: '17952', nome: 'GABRIEL FERNANDO REIS SILVA', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-18113', matricula: '18113', nome: 'HYURI CRISTOPHER DA SILVA OLIV', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-18130', matricula: '18130', nome: 'GABRIEL LIMA OLIVEIRA', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-18131', matricula: '18131', nome: 'KAIQUE MIRANDA SILVA', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() },
      { id: 'wf-18158', matricula: '18158', nome: 'OSEIAS DOS SANTOS ARAUJO', funcao: 'Ajudante', disciplina: 'Mecânica', centroCusto: '05002101', createdAt: now() }
    ],
    diman_meeting_tasks: [],
    [KEYS.vacations]: []
  };

  function getRaw(key) {
    try {
      const d = localStorage.getItem(key);
      let arr = d ? JSON.parse(d) : INITIAL_DATA[key] || [];
      if (Array.isArray(arr) && arr.length > 0 && arr[0] && arr[0].id) {
         const latestMap = new Map();
         arr.forEach(item => {
            if (!item || !item.id) return;
            const existing = latestMap.get(item.id);
            if (!existing) {
               latestMap.set(item.id, item);
            } else {
               const existTime = existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
               const newTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
               if (newTime > existTime) latestMap.set(item.id, item);
            }
         });
         arr = Array.from(latestMap.values());
      }
      return arr;
    } catch (e) { 
      console.error('Storage error for key: ' + key, e);
      const val = localStorage.getItem(key);
      if (val) {
        localStorage.setItem(key + '_corrupted_' + Date.now(), val);
      }
      return INITIAL_DATA[key] || []; 
    }
  }
  function get(key) {
    let arr = getRaw(key);
    if (SCOPED_KEYS.has(key) && Array.isArray(arr) && hasActiveSession()) {
      const emp = getCurrentEmpresa();
      return arr.filter(item => getItemEmpresa(item) === emp);
    }
    return arr;
  }
  function getObj(key) {
    try { return JSON.parse(localStorage.getItem(key) || '{}'); }
    catch { return {}; }
  }
  const syncTimeouts = {};
  async function syncToSupabase(collection, explicitData) {
    localStorage.setItem('diman_unsynced', 'true');
    if (!supabaseClient) return;
    
    if (Array.isArray(explicitData)) {
        const explicitIds = explicitData.filter(Boolean).map(i => i.id).filter(Boolean);
        if (explicitIds.length > 0) {
            try {
                const queueKey = `diman_dirty_${collection}`;
                const queue = JSON.parse(localStorage.getItem(queueKey) || '[]');
                const newQueue = Array.from(new Set([...queue, ...explicitIds]));
                localStorage.setItem(queueKey, JSON.stringify(newQueue));
            } catch(e) {}
        }
    }
    
    if (syncTimeouts[collection]) clearTimeout(syncTimeouts[collection]);
    
    syncTimeouts[collection] = setTimeout(async () => {
      try {
        let upsertPayload = [];
        let dirtyIdsToClear = [];
        
        try {
            const queueKey = `diman_dirty_${collection}`;
            const queue = JSON.parse(localStorage.getItem(queueKey) || '[]');
            if (queue.length > 0) {
                const allData = getRaw(collection) || [];
                const queueSet = new Set(queue);
                const itemsToPush = allData.filter(item => item && queueSet.has(item.id));
                upsertPayload = itemsToPush.map(item => ({ collection: collection, key: item.id, data: item, updated_at: new Date().toISOString() }));
                dirtyIdsToClear = queue;
            }
        } catch(e) {}
         
        try {
           const tombstones = JSON.parse(localStorage.getItem('diman_tombstones') || '[]');
           const colTomb = tombstones.filter(t => t.collection === collection);
           colTomb.forEach(t => {
              upsertPayload.push({ collection: collection, key: t.key, data: { id: t.key, _deleted: true }, updated_at: new Date().toISOString() });
           });
        } catch(e) {}
        
        if (upsertPayload.length === 0) {
            if (Object.values(syncTimeouts).length <= 1) localStorage.setItem('diman_unsynced', 'false');
            return;
        }

        const { error } = await supabaseClient.from('diman_store')
          .upsert(upsertPayload, { onConflict: 'collection,key' });
        
        if (error) {
          console.error('Supabase Sync Error:', error);
          localStorage.setItem('diman_unsynced', 'true');
        } else {
          try {
              if (dirtyIdsToClear.length > 0) {
                  const queueKey = `diman_dirty_${collection}`;
                  const currentQueue = JSON.parse(localStorage.getItem(queueKey) || '[]');
                  const newQueue = currentQueue.filter(id => !dirtyIdsToClear.includes(id));
                  localStorage.setItem(queueKey, JSON.stringify(newQueue));
              }
              const tombstones = JSON.parse(localStorage.getItem('diman_tombstones') || '[]');
              const remainingTombstones = tombstones.filter(t => t.collection !== collection);
              if (tombstones.length !== remainingTombstones.length) {
                  localStorage.setItem('diman_tombstones', JSON.stringify(remainingTombstones));
              }
          } catch(e) {}

          if (Object.values(syncTimeouts).length <= 1 || localStorage.getItem('diman_unsynced') !== 'true') {
            localStorage.setItem('diman_unsynced', 'false');
          }
        }
      } catch (err) {
        console.error('Supabase Sync Exception:', err);
        localStorage.setItem('diman_unsynced', 'true');
      }
    }, 1000);
  }

  async function deleteFromSupabase(collection, key) {
     // Sempre salva localmente primeiro para garantir a deleção offline
     try {
        const tombstones = JSON.parse(localStorage.getItem('diman_tombstones') || '[]');
        if (!tombstones.find(t => t.collection === collection && t.key === key)) {
           tombstones.push({ collection, key, timestamp: new Date().toISOString() });
           localStorage.setItem('diman_tombstones', JSON.stringify(tombstones));
           localStorage.setItem('diman_unsynced', 'true');
        }
     } catch(e) {}

     if (!supabaseClient) return;
     try {
        await supabaseClient.from('diman_store').upsert({ 
            collection: collection, 
            key: key, 
            data: { id: key, _deleted: true }, 
            updated_at: new Date().toISOString() 
        }, { onConflict: 'collection,key' });
        
        // Clean up legacy 'all' key to avoid ghost records coming back on next page reload
        await supabaseClient.from('diman_store').update({ data: [], updated_at: new Date().toISOString() }).match({ collection: collection, key: 'all' });
     } catch (err) {
        console.error('Supabase Delete Error:', err);
     }
  }
  function setRaw(key, data) {
    if (typeof data === 'undefined') return false;
    let oldData = [];
    try { oldData = JSON.parse(localStorage.getItem(key)) || []; } catch(e){}
    
    let changedItems = [];
    let hasDeletions = false;
    
    if (Array.isArray(oldData) && Array.isArray(data)) {
       const newIds = new Set(data.filter(Boolean).map(i => i.id).filter(Boolean));
       const deletedItems = oldData.filter(i => i && i.id && !newIds.has(i.id));
       deletedItems.forEach(item => {
           hasDeletions = true;
           deleteFromSupabase(key, item.id);
       });
       
       const oldMap = new Map(oldData.filter(Boolean).map(i => [i.id, i]));
       data.forEach(item => {
           if (!item || !item.id) return;
           const old = oldMap.get(item.id);
           const oldTime = old && old.updatedAt ? new Date(old.updatedAt).getTime() : 0;
           const newTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
           if (!old || newTime > oldTime || JSON.stringify(old) !== JSON.stringify(item)) {
               changedItems.push(item);
           }
       });
    } else {
       changedItems = Array.isArray(data) ? data : [data];
    }

    let localDataToSave = data;
    if (Array.isArray(data)) {
       localDataToSave = stripLargeFields(key, data);
    }

    try {
      localStorage.setItem(key, JSON.stringify(localDataToSave)); 
    } catch(err) {
      if (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
        if (key === KEYS.tasks && Array.isArray(localDataToSave)) {
            let emergencyData = localDataToSave.map(t => {
                if (t && t.status === 'Concluída') {
                    if (t.fotoComprovacao || (t.anexos && t.anexos.length)) {
                        const copy = { ...t };
                        delete copy.fotoComprovacao;
                        delete copy.anexos;
                        return copy;
                    }
                }
                return t;
            });
            try {
               localStorage.setItem(key, JSON.stringify(emergencyData));
               if (window.Toast) window.Toast.info('Memória Otimizada', 'Foi necessário otimizar a memória removendo fotos antigas para concluir esta tarefa.', 5000);
               syncToSupabase(key, emergencyData);
               return true;
            } catch(e2) {
               if (window.Toast) window.Toast.error('Memória Cheia', 'O limite de armazenamento do navegador foi atingido. Apague alguns arquivos do sistema.', 8000);
               return false;
            }
        }
        if (window.Toast) window.Toast.error('Memória Cheia', 'O limite de armazenamento do navegador foi atingido. Apague alguns arquivos ou use links.', 8000);
        return false;
      }
      throw err;
    }
    
    if (changedItems.length > 0 || hasDeletions) {
        syncToSupabase(key, changedItems);
    }
    return true;
  }

  function set(key, data) {
    if (typeof data === 'undefined') return false;
    const isScoped = SCOPED_KEYS.has(key) && Array.isArray(data) && hasActiveSession();
    if (!isScoped) {
      return setRaw(key, data);
    }

    const currentEmp = getCurrentEmpresa();
    const oldDataFull = getRaw(key);
    const otherCompanyItems = Array.isArray(oldDataFull)
      ? oldDataFull.filter(i => i && getItemEmpresa(i) !== currentEmp)
      : [];
    const sameCompanyOld = Array.isArray(oldDataFull)
      ? oldDataFull.filter(i => i && getItemEmpresa(i) === currentEmp)
      : [];

    const taggedData = data.map(item => {
      if (!item || typeof item !== 'object') return item;
      return { ...item, empresa: item.empresa || currentEmp };
    });

    let changedItems = [];
    let hasDeletions = false;

    const newIds = new Set(taggedData.filter(Boolean).map(i => i.id).filter(Boolean));
    const deletedItems = sameCompanyOld.filter(i => i && i.id && !newIds.has(i.id));
    deletedItems.forEach(item => {
      hasDeletions = true;
      deleteFromSupabase(key, item.id);
    });

    const oldMap = new Map(sameCompanyOld.filter(Boolean).map(i => [i.id, i]));
    taggedData.forEach(item => {
      if (!item || !item.id) return;
      const old = oldMap.get(item.id);
      const oldTime = old && old.updatedAt ? new Date(old.updatedAt).getTime() : 0;
      const newTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
      if (!old || newTime > oldTime || JSON.stringify(old) !== JSON.stringify(item)) {
        changedItems.push(item);
      }
    });

    const mergedFullData = stripLargeFields(key, [...otherCompanyItems, ...taggedData]);

    try {
      localStorage.setItem(key, JSON.stringify(mergedFullData));
    } catch(err) {
      if (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
        if (key === KEYS.tasks && Array.isArray(mergedFullData)) {
            let emergencyData = mergedFullData.map(t => {
                if (t && t.status === 'Concluída') {
                    if (t.fotoComprovacao || (t.anexos && t.anexos.length)) {
                        const copy = { ...t };
                        delete copy.fotoComprovacao;
                        delete copy.anexos;
                        return copy;
                    }
                }
                return t;
            });
            try {
               localStorage.setItem(key, JSON.stringify(emergencyData));
               if (window.Toast) window.Toast.info('Memória Otimizada', 'Foi necessário otimizar a memória removendo fotos antigas para concluir esta tarefa.', 5000);
               syncToSupabase(key, changedItems);
               return true;
            } catch(e2) {
               if (window.Toast) window.Toast.error('Memória Cheia', 'O limite de armazenamento do navegador foi atingido. Apague alguns arquivos do sistema.', 8000);
               return false;
            }
        }
        if (window.Toast) window.Toast.error('Memória Cheia', 'O limite de armazenamento do navegador foi atingido. Apague alguns arquivos ou use links.', 8000);
        return false;
      }
      throw err;
    }

    if (changedItems.length > 0 || hasDeletions) {
      syncToSupabase(key, changedItems);
    }
    return true;
  }
  function uid(prefix = 'id') { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`; }

  async function forceSyncAll() {
    if (!supabaseClient) {
      if (window.Toast) window.Toast.error('Erro de Sincronização', 'Cliente do Supabase não conectado.');
      return;
    }
    const allKeys = Object.values(KEYS);
    for (const k of allKeys) {
      if (k === KEYS.audit) continue; 
      syncToSupabase(k, []); // Push only dirty items and tombstones
    }
    
    // Pull the latest data to merge properly
    setTimeout(() => {
        if (window.DB && window.DB.initSupabase) window.DB.initSupabase(true);
    }, 1500);
  }

  // Automatic sync when coming back online
  window.addEventListener('online', () => {
    if (localStorage.getItem('diman_unsynced') === 'true') {
      console.log('[DIMAN] Dispositivo conectado. Sincronizando dados offline...');
      if (window.Toast) window.Toast.info('Dispositivo Online', 'Sincronizando dados com a nuvem...');
      forceSyncAll();
    }
  });

  async function initSupabase(force = false) {
    if (!supabaseClient) return;
    try {
      // 0. Checar Sinal Global de Reset no Supabase antes de qualquer mesclagem
      try {
        const { data: sigData, error: sigErr } = await supabaseClient
          .from('diman_store')
          .select('*')
          .eq('collection', '__system__')
          .eq('key', 'reset_signal')
          .maybeSingle();

        if (sigData && sigData.data && sigData.data.resetAt) {
          const remoteResetAt = sigData.data.resetAt;
          const lastApplied = localStorage.getItem('diman_last_reset_applied') || '1970-01-01T00:00:00.000Z';
          if (new Date(remoteResetAt).getTime() > new Date(lastApplied).getTime()) {
            console.log('[DIMAN] Reset global detectado neste computador! Limpando dados locais...');

            // Preservar apenas Mão de Obra, Usuários e Sessão
            const wf = localStorage.getItem(KEYS.workforce);
            const usrs = localStorage.getItem(KEYS.users);
            const sess = localStorage.getItem('diman_session');

            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k && k.startsWith('diman_')) keysToRemove.push(k);
            }
            keysToRemove.forEach(k => localStorage.removeItem(k));

            if (wf) localStorage.setItem(KEYS.workforce, wf);
            if (usrs) localStorage.setItem(KEYS.users, usrs);
            if (sess) localStorage.setItem('diman_session', sess);

            localStorage.setItem('diman_last_reset_applied', remoteResetAt);
            localStorage.setItem('diman_unsynced', 'false');

            if (window.Toast) {
              window.Toast.info('Sistema Reiniciado', 'O sistema foi zerado pelo administrador. Mão de obra mantida.', 6000);
            }
            setTimeout(() => {
              window.location.reload();
            }, 400);
            return;
          }
        }
      } catch(sigEx) {
        console.warn('[DIMAN] Não foi possível verificar o sinal de reset:', sigEx);
      }

      // 1. Initial fetch (Excluding photos to avoid massive memory usage)
      // Paginated to avoid 1000 rows limit from Supabase API
      let allFetchedData = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;
      let fetchError = null;
      
      const lastSyncKey = 'diman_last_sync_time';
      const syncStartTime = new Date().toISOString();

      while (hasMore) {
        let query = supabaseClient.from('diman_store')
          .select('*')
          .not('collection', 'ilike', 'photo_%');
          
        // Removed clock-dependent differential sync to fix missing updates
        
        const { data, error } = await query.range(page * pageSize, (page + 1) * pageSize - 1);
        
        if (error) {
          fetchError = error;
          break;
        }
        
        if (data && data.length > 0) {
          allFetchedData = allFetchedData.concat(data);
        }
        
        if (!data || data.length < pageSize) {
          hasMore = false;
        } else {
          page++;
        }
      }

      if (fetchError) { 
         console.error('Supabase fetch error:', fetchError); 
         if (window.Toast) window.Toast.error('Falha de Conexão Nuvem', fetchError.message || 'Erro ao conectar com o Supabase. Você está offline ou a chave é inválida.');
         return; 
      }
      const data = allFetchedData;
      if (data && data.length > 0) {
          const groupedData = {};
          const allData = {};
          
          data.forEach(row => {
            if (row.key === 'all') {
              allData[row.collection] = row.data;
            } else {
              if (!groupedData[row.collection]) groupedData[row.collection] = [];
              groupedData[row.collection].push(row.data);
            }
          });
          
          let localTombstones = [];
          try { localTombstones = JSON.parse(localStorage.getItem('diman_tombstones') || '[]'); } catch(e){}

          const allKeys = new Set([...Object.keys(allData), ...Object.keys(groupedData), ...Object.values(KEYS)]);

          for (const collection of allKeys) {
            let localArr = [];
            const hasLocalData = localStorage.getItem(collection) !== null;
            try { localArr = JSON.parse(localStorage.getItem(collection)) || []; } catch(e){}
            if (!Array.isArray(localArr)) localArr = [];

            let baseArr = allData[collection] || [];
            if (!Array.isArray(baseArr)) baseArr = [];

            const mergedMap = new Map();
            
            // 1. Inserir dados locais primeiro APENAS se o localStorage tiver dados reais
            // Se o localStorage estiver vazio/ausente, os dados da nuvem sempre prevalecem
            if (hasLocalData && localArr.length > 0) {
              localArr.forEach(item => { if (item && item.id) mergedMap.set(item.id, item); });
            }

            // 2. Mesclar baseArr (key: 'all' do Supabase)
            baseArr.forEach(item => {
               if (item && item.id) {
                   const existing = mergedMap.get(item.id);
                   const existTime = existing && existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
                   const newTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
                   
                   if (existing && existing.status !== item.status) {
                        const existStatusTime = existing._statusUpdatedAt ? new Date(existing._statusUpdatedAt).getTime() : 0;
                        const newStatusTime = item._statusUpdatedAt ? new Date(item._statusUpdatedAt).getTime() : 0;
                        if (existStatusTime > newStatusTime) {
                           item.status = existing.status;
                           item._statusUpdatedAt = existing._statusUpdatedAt;
                           syncToSupabase(collection, [item]);
                        } else if (newStatusTime > existStatusTime) {
                           existing.status = item.status;
                           existing._statusUpdatedAt = item._statusUpdatedAt;
                        } else if (existStatusTime === 0 && newStatusTime === 0) {
                           if (item.status === 'Liberado' || existing.status === 'Liberado') {
                               existing.status = 'Liberado';
                               item.status = 'Liberado';
                           }
                        }
                    }
                    
                   // Se não há dado local (mergedMap vazio), sempre aceita da nuvem
                   // Se há dado local, usa o mais recente
                   if (!existing || newTime >= existTime || existTime === 0) {
                      mergedMap.set(item.id, item);
                   } else if (existTime > newTime) {
                      syncToSupabase(collection, [existing]);
                   }
               }
            });

            // 3. Mesclar groupedData (linhas individuais do Supabase)
            const arr = groupedData[collection] || [];
            arr.forEach(item => { 
              if (item && item.id) {
                if (item._deleted) {
                  mergedMap.delete(item.id);
                  return;
                }
                const existing = mergedMap.get(item.id);
                const existTime = existing && existing.updatedAt ? new Date(existing.updatedAt).getTime() : 0;
                const newTime = item.updatedAt ? new Date(item.updatedAt).getTime() : 0;
                
                if (existing && existing.status !== item.status) {
                    const existStatusTime = existing._statusUpdatedAt ? new Date(existing._statusUpdatedAt).getTime() : 0;
                    const newStatusTime = item._statusUpdatedAt ? new Date(item._statusUpdatedAt).getTime() : 0;
                    if (existStatusTime > newStatusTime) {
                       item.status = existing.status;
                       item._statusUpdatedAt = existing._statusUpdatedAt;
                       syncToSupabase(collection, [item]);
                    } else if (newStatusTime > existStatusTime) {
                       existing.status = item.status;
                       existing._statusUpdatedAt = item._statusUpdatedAt;
                    } else if (existStatusTime === 0 && newStatusTime === 0) {
                       if (item.status === 'Liberado' || existing.status === 'Liberado') {
                           existing.status = 'Liberado';
                           item.status = 'Liberado';
                       }
                    }
                }
                
                if (!existing || newTime >= existTime) {
                  mergedMap.set(item.id, item);
                } else if (existTime > newTime) {
                  syncToSupabase(collection, [existing]);
                }
              }
            });

            // 4. Aplicar tombstones locais (Garante que exclusões feitas offline ou não sincronizadas NUNCA voltem)
            const colTomb = localTombstones.filter(t => t.collection === collection);
            colTomb.forEach(t => {
               if (mergedMap.has(t.key)) {
                  mergedMap.delete(t.key);
                  syncToSupabase(collection, []);
               }
            });
            
            let finalArray = Array.from(mergedMap.values());
            finalArray = stripLargeFields(collection, finalArray);
            
            if (collection === 'diman_users') {
              try {
                const blacklist = JSON.parse(localStorage.getItem('diman_deleted_users')||'[]');
                if (blacklist.length > 0) {
                  finalArray = finalArray.filter(u => !blacklist.includes(u.id));
                }
              } catch(e) {}
            }
            
            try { localStorage.setItem(collection, JSON.stringify(finalArray)); } catch(e){}
          }

          // Auto re-render desativado para evitar picotamento na tela
      }
      
      if (!fetchError) {
         localStorage.setItem('diman_last_sync_time', syncStartTime);
      }

      // 2. Real-time subscription (DESATIVADO PARA ECONOMIA DE BANCO DE DADOS)
      /*
      supabaseClient
        .channel('diman-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'diman_store' }, payload => {
           // Lógica de tempo real removida para evitar consumo de conexões e reads
        })
        .subscribe();
      */
    } catch(e) {
      console.error('Failed to init Supabase:', e);
    }
  }

  window.RescueCloudData = async function() {
    if (!supabaseClient) {
      alert("Erro: Sistema não está conectado à nuvem.");
      return;
    }
    try {
      const { data, error } = await supabaseClient.from('diman_store').select('*');
      if (error) throw error;
      if (data && data.length > 0) {
        const groupedData = {};
        const allData = {};
        
        data.forEach(row => {
          if (row.key === 'all') {
            allData[row.collection] = row.data;
          } else {
            if (!groupedData[row.collection]) groupedData[row.collection] = [];
            groupedData[row.collection].push(row.data);
          }
        });
        
        // Restore all collections to base arrays
        for (const [collection, arr] of Object.entries(allData)) {
          localStorage.setItem(collection, JSON.stringify(arr));
        }
        
        // Merge individual rows
        for (const [collection, arr] of Object.entries(groupedData)) {
          let baseArr = [];
          try { baseArr = JSON.parse(localStorage.getItem(collection)) || []; } catch(e){}
          if (!Array.isArray(baseArr)) baseArr = [];
          const mergedMap = new Map();
          baseArr.forEach(item => { if (item && item.id) mergedMap.set(item.id, item); });
          arr.forEach(item => { if (item && item.id) mergedMap.set(item.id, item); });
          let finalArray = Array.from(mergedMap.values());
          if (collection === 'diman_tasks') finalArray = stripLargeFields(collection, finalArray);
          try { localStorage.setItem(collection, JSON.stringify(finalArray)); } catch(e){}
        }

        localStorage.setItem('diman_unsynced', 'false');
        alert("Restruturação concluída com sucesso! Suas tarefas foram recuperadas da nuvem.");
        window.location.reload();
      } else {
        alert("Nenhum dado encontrado na nuvem.");
      }
    } catch (e) {
      alert("Erro ao recuperar: " + e.message);
    }
  };

  window.FactoryReset = async function() {
    if(!confirm("TEM CERTEZA? Isso vai apagar todas as tarefas, horas, restrições e custos. Manterá apenas equipamentos e lista de funcionários.")) return;
    
    const keepKeys = [KEYS.equipment, KEYS.workforce, KEYS.users, KEYS.settings];
    Object.values(KEYS).forEach(k => {
      if(!keepKeys.includes(k)) {
        localStorage.setItem(k, '[]');
      }
    });
    
    // Clear equipment timelines and progress
    let eqs = get(KEYS.equipment);
    eqs = eqs.map(e => ({ ...e, timeline: [], replanning: [], pctGeral: 0 }));
    localStorage.setItem(KEYS.equipment, JSON.stringify(eqs));

    localStorage.setItem('diman_unsynced', 'true');
    await forceSyncAll();
    alert("Sistema completamente limpo. Iniciando do zero!");
    window.location.href = window.location.pathname;
  };

  // ==================== WIPE TOTAL ====================
  window.FullWipeAll = function() {
    // Modal customizado de confirmação dupla (sem alert/confirm nativo)
    const existing = document.getElementById('_fullwipe_modal');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = '_fullwipe_modal';
    overlay.style.cssText = `
      position:fixed;inset:0;z-index:99999;
      background:rgba(0,0,0,0.7);
      display:flex;align-items:center;justify-content:center;
    `;
    overlay.innerHTML = `
      <div style="
        background:var(--bg-card,#1e1e2e);
        border:1px solid var(--color-danger,#ef4444);
        border-radius:12px;padding:32px;max-width:460px;width:92%;
        box-shadow:0 20px 60px rgba(0,0,0,0.6);
      ">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;">
          <svg fill="none" viewBox="0 0 24 24" stroke="#ef4444" style="width:32px;height:32px;flex-shrink:0;">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
          </svg>
          <span style="font-size:18px;font-weight:700;color:var(--color-danger,#ef4444);">
            ZERAR SISTEMA PARA INICIAR DO ZERO
          </span>
        </div>
        <p style="color:var(--text-secondary,#ccc);font-size:14px;margin-bottom:12px;">
          Esta ação vai reiniciar os dados operacionais em <strong style="color:#fff;">todos os computadores</strong>:
        </p>
        <div style="background:rgba(239,68,68,0.1);border-left:3px solid #ef4444;padding:10px 14px;border-radius:4px;margin-bottom:12px;">
          <p style="color:#ef4444;font-size:13px;font-weight:600;margin:0 0 4px 0;">
            🗑️ Serão apagados completamente:
          </p>
          <span style="color:var(--text-secondary,#ccc);font-size:12px;line-height:1.6;">
            Equipamentos, Tarefas, Horas, Peças, Restrições, Custos, Reuniões e Histórico.
          </span>
        </div>
        <div style="background:rgba(34,197,94,0.1);border-left:3px solid #22c55e;padding:10px 14px;border-radius:4px;margin-bottom:14px;">
          <p style="color:#22c55e;font-size:13px;font-weight:600;margin:0 0 4px 0;">
            ✅ Serão PRESERVADOS:
          </p>
          <span style="color:var(--text-secondary,#ccc);font-size:12px;line-height:1.6;">
            Toda a lista de Mão de Obra (funcionários) e Usuários de acesso ao sistema.
          </span>
        </div>
        <p style="color:var(--text-muted,#888);font-size:12px;margin-bottom:20px;">
          ⚡ O reset será sincronizado para todos os outros computadores que acessarem.
        </p>
        <div style="display:flex;gap:10px;justify-content:flex-end;">
          <button id="_fullwipe_cancel" style="
            padding:10px 20px;border:1px solid var(--border-default,#333);
            background:transparent;color:var(--text-secondary,#ccc);
            border-radius:8px;cursor:pointer;font-size:14px;
          ">Cancelar</button>
          <button id="_fullwipe_confirm" style="
            padding:10px 24px;background:#ef4444;color:#fff;
            border:none;border-radius:8px;cursor:pointer;
            font-size:14px;font-weight:700;
          ">Sim, Zerar Sistema</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    document.getElementById('_fullwipe_cancel').onclick = () => overlay.remove();
    document.getElementById('_fullwipe_confirm').onclick = async () => {
      overlay.remove();
      await _executeFullWipe();
    };
  };

  async function _executeFullWipe() {
    const loading = document.createElement('div');
    loading.id = '_fullwipe_loading';
    loading.style.cssText = `
      position:fixed;inset:0;z-index:99999;
      background:rgba(0,0,0,0.85);
      display:flex;flex-direction:column;align-items:center;justify-content:center;
      gap:16px;color:#fff;font-size:16px;
    `;
    loading.innerHTML = `
      <svg style="width:48px;height:48px;animation:spin 1s linear infinite;" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
      </svg>
      <style>@keyframes spin{to{transform:rotate(360deg)}}</style>
      <span>Zerando sistema e preservando mão de obra...</span>
    `;
    document.body.appendChild(loading);

    try {
      const currentEmp = getCurrentEmpresa();
      const resetAt = new Date().toISOString();
      const userSession = (window.Auth && window.Auth.getSession) ? window.Auth.getSession() : null;
      const userName = userSession ? userSession.nome : 'Administrador';

      if (currentEmp !== 'GEOSOL') {
        const scopedToClear = [
          KEYS.equipment, KEYS.tasks, KEYS.parts, KEYS.timesheets, KEYS.replannings,
          KEYS.restrictions, KEYS.costs, KEYS.lessons, KEYS.notifications, KEYS.solicitacoes,
          KEYS.manuals, KEYS.manualFolders, KEYS.meetingTasks, KEYS.followupTasks,
          KEYS.vacations, KEYS.assets, KEYS.actionPlans, KEYS.checklists
        ];
        scopedToClear.forEach(col => set(col, []));
        const wf = get(KEYS.workforce).map(w => ({
          ...w, equipmentId: '', currentTaskId: null, currentState: 'Ocioso',
          justificativa: '', currentPauseReason: '', currentActionStartTime: null
        }));
        set(KEYS.workforce, wf);
        if (document.getElementById('_fullwipe_loading')) document.getElementById('_fullwipe_loading').remove();
        if (window.Toast) window.Toast.success('Dados Zerados', `Todos os dados da empresa ${currentEmp} foram zerados.`);
        setTimeout(() => window.location.reload(), 1200);
        return;
      }

      // 1. Obter e higienizar a Mão de Obra para ficarem prontos e livres
      let currentWf = get(KEYS.workforce) || [];
      if (!Array.isArray(currentWf) || currentWf.length === 0) {
        currentWf = INITIAL_DATA[KEYS.workforce] || [];
      }
      const cleanedWorkforce = currentWf.map(w => ({
        ...w,
        equipmentId: '',
        currentTaskId: null,
        currentState: 'Ocioso',
        justificativa: '',
        currentPauseReason: '',
        currentActionStartTime: null
      }));

      // Obter usuários e sessão
      const currentUsers = localStorage.getItem(KEYS.users);
      const currentSession = localStorage.getItem('diman_session');

      // 2. Limpar Supabase
      if (supabaseClient) {
        try {
          const collectionsToWipe = [
            KEYS.equipment, KEYS.tasks, KEYS.parts, KEYS.timesheets, KEYS.replannings,
            KEYS.restrictions, KEYS.costs, KEYS.lessons, KEYS.notifications, KEYS.kpiCache,
            KEYS.settings, KEYS.solicitacoes, KEYS.manuals, KEYS.manualFolders, KEYS.meetingTasks,
            KEYS.followupTasks, KEYS.vacations, KEYS.assets, KEYS.audit
          ];

          for (const col of collectionsToWipe) {
            try {
              await supabaseClient.from('diman_store').delete().eq('collection', col);
            } catch(e) {}
          }

          // Salvar mão de obra preservada no Supabase
          if (cleanedWorkforce.length > 0) {
            try {
              await supabaseClient.from('diman_store').upsert(
                cleanedWorkforce.map(w => ({
                  collection: KEYS.workforce,
                  key: w.id,
                  data: w,
                  updated_at: resetAt
                })),
                { onConflict: 'collection,key' }
              );
            } catch(e) {}
          }

          // Gravar sinal global de reset no Supabase
          try {
            await supabaseClient.from('diman_store').upsert({
              collection: '__system__',
              key: 'reset_signal',
              data: {
                resetAt: resetAt,
                resetBy: userName,
                keep: ['diman_workforce', 'diman_users']
              },
              updated_at: resetAt
            }, { onConflict: 'collection,key' });
          } catch(e) {}

        } catch(e) {
          console.error('Supabase wipe warning/error:', e);
        }
      }

      // 3. Limpar localStorage local
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('diman_')) keysToRemove.push(k);
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));

      // 4. Restaurar apenas Mão de Obra e Usuários no localStorage
      localStorage.setItem(KEYS.workforce, JSON.stringify(cleanedWorkforce));
      if (currentUsers) localStorage.setItem(KEYS.users, currentUsers);
      if (currentSession) localStorage.setItem('diman_session', currentSession);

      localStorage.setItem('diman_last_reset_applied', resetAt);
      localStorage.setItem('diman_unsynced', 'false');

      if (document.getElementById('_fullwipe_loading')) {
        document.getElementById('_fullwipe_loading').remove();
      }

      // Modal customizado de sucesso
      const done = document.createElement('div');
      done.style.cssText = `
        position:fixed;inset:0;z-index:99999;
        background:rgba(0,0,0,0.8);
        display:flex;align-items:center;justify-content:center;
      `;
      done.innerHTML = `
        <div style="
          background:var(--bg-card,#1e1e2e);border:1px solid #22c55e;
          border-radius:12px;padding:32px;max-width:420px;width:90%;text-align:center;
        ">
          <svg fill="none" viewBox="0 0 24 24" stroke="#22c55e" style="width:48px;height:48px;margin:0 auto 12px;">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
          </svg>
          <h3 style="color:#22c55e;margin-bottom:8px;">Sistema zerado com sucesso!</h3>
          <p style="color:var(--text-secondary,#ccc);font-size:13px;margin-bottom:12px;">
            Todos os equipamentos, tarefas e restrições foram apagados.
          </p>
          <p style="color:#22c55e;font-size:13px;font-weight:600;margin-bottom:20px;">
            ✅ A Mão de Obra (${cleanedWorkforce.length} profissionais) foi mantida intacta!
          </p>
          <button onclick="window.location.href=window.location.pathname" style="
            padding:10px 28px;background:#22c55e;color:#fff;
            border:none;border-radius:8px;cursor:pointer;font-weight:700;font-size:14px;
          ">OK, Reiniciar</button>
        </div>
      `;
      document.body.appendChild(done);

    } catch(err) {
      if (document.getElementById('_fullwipe_loading')) document.getElementById('_fullwipe_loading').remove();
      if (window.Toast) window.Toast.error('Erro ao Zerar', err.message || 'Falha ao limpar o sistema.', 8000);
      else alert('Erro ao zerar: ' + err.message);
    }
  }

  // ==================== EQUIPMENT ====================
  const equipment = {
    list: () => get(KEYS.equipment),
    get: id => get(KEYS.equipment).find(e => String(e.id) === String(id)),
    create(data) {
      const items = get(KEYS.equipment);
      const item = { id: uid('eq'), ...data, createdAt: now(), updatedAt: now(), _etapaUpdatedAt: now(), timeline: [], replanning: [] };
      items.push(item);
      set(KEYS.equipment, items);
      if (window.Auth && window.Auth.addAuditLog) window.Auth.addAuditLog('CREATE_EQUIPMENT', `Equipamento ${data.nome} criado`, data);
      if (window.events && window.events.emit) window.events.emit('equipment:created', item);
      return item;
    },
    update(id, data) {
      const items = get(KEYS.equipment);
      const idx = items.findIndex(e => String(e.id) === String(id));
      if (idx === -1) return null;
      const before = { ...items[idx] };
      
      if (data.status !== undefined && data.status !== before.status) {
        data._statusUpdatedAt = now();
      }
      if (data.etapaAtual !== undefined && data.etapaAtual !== before.etapaAtual) {
        data._etapaUpdatedAt = now();
      }
      
      items[idx] = { ...items[idx], ...data, updatedAt: now() };
      set(KEYS.equipment, items);

      if (data.status === 'Liberado') {
        const wItems = get(KEYS.workforce);
        let changed = false;
        wItems.forEach(w => {
          if (w.equipmentId === id) {
            w.equipmentId = '';
            w.justificativa = '';
            changed = true;
          }
        });
        if (changed) {
          set(KEYS.workforce, wItems);
        }
      }

      if (before.status === 'Liberado' && data.status && (data.status === 'Em Manutenção' || data.status === 'Aguardando Manutenção' || data.status === 'Backlog')) {
        const tItems = get(KEYS.tasks);
        const remainingTasks = tItems.filter(t => String(t.equipmentId) !== String(id));
        if (tItems.length !== remainingTasks.length) {
          set(KEYS.tasks, remainingTasks);
        }
      }

      if (window.Auth && window.Auth.addAuditLog) window.Auth.addAuditLog('UPDATE_EQUIPMENT', `Equipamento ${items[idx].nome} atualizado`, { before, after: items[idx] });
      if (window.events && window.events.emit) window.events.emit('equipment:updated', items[idx]);
      return items[idx];
    },
    delete(id) {
      const items = get(KEYS.equipment);
      const eq = items.find(e => String(e.id) === String(id));
      set(KEYS.equipment, items.filter(e => String(e.id) !== String(id)));
      if (eq) { 
        if (window.Auth && window.Auth.addAuditLog) window.Auth.addAuditLog('DELETE_EQUIPMENT', `Equipamento ${eq.nome} removido`, null); 
        if (window.events && window.events.emit) window.events.emit('equipment:deleted', id);
        deleteFromSupabase(KEYS.equipment, id);
      }
      return true;
    },
    addTimeline(id, event) {
      const items = get(KEYS.equipment);
      const idx = items.findIndex(e => String(e.id) === String(id));
      if (idx === -1) return;
      if (!items[idx].timeline) items[idx].timeline = [];
      items[idx].timeline.push({ id: uid('tl'), ...event, timestamp: now() });
      items[idx].updatedAt = now();
      set(KEYS.equipment, items);
      if (window.events && window.events.emit) window.events.emit('timeline:updated', { equipmentId: id });
    },
    addReplanning(id, data) {
      const items = get(KEYS.equipment);
      const idx = items.findIndex(e => String(e.id) === String(id));
      if (idx === -1) return;
      if (!items[idx].replanning) items[idx].replanning = [];
      const n = items[idx].replanning.length + 1;
      const entry = { id: uid('rp'), numero: n, label: `R${n}`, ...data, createdAt: now() };
      items[idx].replanning.push(entry);
      items[idx].updatedAt = now();
      set(KEYS.equipment, items);
      if (window.Auth && window.Auth.addAuditLog) window.Auth.addAuditLog('REPLANNING', `Replanejamento R${n} criado para ${items[idx].nome}`, data);
      if (window.events && window.events.emit) window.events.emit('replanning:created', { equipmentId: id, entry });
      return entry;
    }
  };

  // ==================== TASKS ====================
  const tasks = {
    list: (equipmentId) => {
      const eqFilter = equipmentId || window.GlobalEqFilter;
      return get(KEYS.tasks).filter(t => !eqFilter || t.equipmentId === eqFilter);
    },
    get: id => get(KEYS.tasks).find(t => String(t.id) === String(id)),
    create(data) {
      const items = get(KEYS.tasks);
      const item = { id: uid('tk'), ...data, status: data.status || 'Não Iniciada', pctExecutado: data.pctExecutado || 0, createdAt: now(), updatedAt: now() };
      items.push(item);
      set(KEYS.tasks, items);
      Auth.addAuditLog('CREATE_TASK', `Tarefa ${data.descricao} criada`, data);
      events.emit('task:created', item);
      recalculateEquipmentProgress(item.equipmentId);
      return item;
    },
    update(id, data) {
      const items = get(KEYS.tasks);
      const idx = items.findIndex(t => String(t.id) === String(id));
      if (idx === -1) return null;
      const before = { ...items[idx] };
      
      items[idx] = { ...items[idx], ...data, updatedAt: now() };
      set(KEYS.tasks, items);
      Auth.addAuditLog('UPDATE_TASK', `Tarefa ${items[idx].descricao} atualizada`, { before, after: items[idx] });
      events.emit('task:updated', items[idx]);
      recalculateEquipmentProgress(items[idx].equipmentId);
      if (before.equipmentId && before.equipmentId !== items[idx].equipmentId) {
        recalculateEquipmentProgress(before.equipmentId);
      }
      return items[idx];
    },
    delete(id) {
      const items = get(KEYS.tasks);
      const t = items.find(x => String(x.id) === String(id));
      set(KEYS.tasks, items.filter(x => x.id !== id));
      if (t) { 
        Auth.addAuditLog('DELETE_TASK', `Tarefa ${t.descricao} removida`, null); 
        events.emit('task:deleted', t);
        recalculateEquipmentProgress(t.equipmentId);
        deleteFromSupabase(KEYS.tasks, id);
      }
    },
    getByEquipment: (eqId) => get(KEYS.tasks).filter(t => t.equipmentId === eqId),
    getAll: () => {
      const eqFilter = window.GlobalEqFilter;
      return get(KEYS.tasks).filter(t => !eqFilter || t.equipmentId === eqFilter);
    }
  };

  // ==================== PARTS ====================
  const parts = {
    list: (equipmentId) => {
      const eqFilter = equipmentId || window.GlobalEqFilter;
      return get(KEYS.parts).filter(p => !eqFilter || p.equipmentId === eqFilter);
    },
    get: id => get(KEYS.parts).find(p => String(p.id) === String(id)),
    create(data) {
      const items = get(KEYS.parts);
      const item = { id: uid('pt'), ...data, status: data.status || 'Solicitada', createdAt: now(), updatedAt: now() };
      items.push(item);
      set(KEYS.parts, items);
      Auth.addAuditLog('CREATE_PART', `Peça ${data.descricao} criada`, data);
      events.emit('part:created', item);
      return item;
    },
    update(id, data) {
      const items = get(KEYS.parts);
      const idx = items.findIndex(p => p.id === id);
      if (idx === -1) return null;
      const before = { ...items[idx] };
      items[idx] = { ...items[idx], ...data, updatedAt: now() };
      set(KEYS.parts, items);
      Auth.addAuditLog('UPDATE_PART', `Peça ${items[idx].descricao} atualizada`, { before, after: items[idx] });
      events.emit('part:updated', items[idx]);
      return items[idx];
    },
    delete(id) {
      const items = get(KEYS.parts);
      const p = items.find(x => x.id === id);
      set(KEYS.parts, items.filter(x => x.id !== id));
      if (p) {
        Auth.addAuditLog('DELETE_PART', `Peça ${p.descricao} removida`, null);
        deleteFromSupabase(KEYS.parts, id);
      }
    },
    getAll: () => {
      const eqFilter = window.GlobalEqFilter;
      return get(KEYS.parts).filter(p => !eqFilter || p.equipmentId === eqFilter);
    }
  };

  // ==================== WORKFORCE ====================
  const workforce = {
    list: () => get(KEYS.workforce),
    get: id => get(KEYS.workforce).find(w => String(w.id) === String(id)),
    create(data) {
      const items = get(KEYS.workforce);
      const item = { id: uid('wf'), ...data, createdAt: now() };
      items.push(item);
      set(KEYS.workforce, items);
      Auth.addAuditLog('CREATE_WORKER', `Trabalhador ${data.nome} criado`, data);
      return item;
    },
    update(id, data) {
      const items = get(KEYS.workforce);
      const idx = items.findIndex(w => String(w.id) === String(id));
      if (idx === -1) return null;
      const before = { ...items[idx] };
      items[idx] = { ...items[idx], ...data, updatedAt: now() };
      set(KEYS.workforce, items);
      Auth.addAuditLog('UPDATE_WORKER', `Trabalhador ${items[idx].nome} atualizado`, { before, after: items[idx] });
      return items[idx];
    },
    delete(id) {
      const items = get(KEYS.workforce);
      const w = items.find(x => String(x.id) === String(id));
      set(KEYS.workforce, items.filter(x => x.id !== id));
      if (w) Auth.addAuditLog('DELETE_WORKER', `Trabalhador ${w.nome} removido`, null);
      deleteFromSupabase(KEYS.workforce, id);
    }
  };

  // ==================== TIMESHEETS ====================
  const timesheets = {
    list: (filters = {}) => {
      let items = get(KEYS.timesheets);
      if (window.GlobalEqFilter) {
        const eqTasks = get(KEYS.tasks).filter(t => t.equipmentId === window.GlobalEqFilter).map(t => t.id);
        items = items.filter(ts => eqTasks.includes(ts.taskId));
      }
      if (filters.equipmentId) items = items.filter(t => t.equipmentId === filters.equipmentId);
      if (filters.workerId)    items = items.filter(t => t.workerId === filters.workerId);
      if (filters.taskId)      items = items.filter(t => t.taskId === filters.taskId);
      if (filters.date)        items = items.filter(t => t.data === filters.date);
      return items;
    },
    getAll: () => get(KEYS.timesheets),
    create(data) {
      const items = get(KEYS.timesheets);
      const item = { id: uid('ts'), ...data, createdAt: now() };
      items.push(item);
      set(KEYS.timesheets, items);
      Auth.addAuditLog('TIMESHEET', `Apontamento de horas criado`, data);
      events.emit('timesheet:created', item);
      return item;
    },
    delete(id) { 
      set(KEYS.timesheets, get(KEYS.timesheets).filter(t => t.id !== id)); 
      deleteFromSupabase(KEYS.timesheets, id);
    }
  };

  // ==================== REPLANNINGS ====================
  const replannings = {
    list: () => get(KEYS.replannings),
    create(data) {
      const items = get(KEYS.replannings);
      const item = { id: uid('rp'), ...data, createdAt: now() };
      items.push(item);
      set(KEYS.replannings, items);
      return item;
    },
    delete(id) { 
      set(KEYS.replannings, get(KEYS.replannings).filter(r => r.id !== id)); 
      deleteFromSupabase(KEYS.replannings, id);
    }
  };

  // ==================== RESTRICTIONS ====================
  const restrictions = {
    list: (equipmentId) => {
      const eqFilter = equipmentId || window.GlobalEqFilter;
      return get(KEYS.restrictions).filter(r => !eqFilter || r.equipmentId === eqFilter);
    },
    getAll: () => {
      const eqFilter = window.GlobalEqFilter;
      return get(KEYS.restrictions).filter(r => !eqFilter || r.equipmentId === eqFilter);
    },
    create(data) {
      const items = get(KEYS.restrictions);
      const item = { id: uid('rs'), ...data, status: 'Aberta', createdAt: now(), updatedAt: now() };
      items.push(item);
      set(KEYS.restrictions, items);
      Auth.addAuditLog('CREATE_RESTRICTION', `Restrição criada: ${data.descricao}`, data);
      events.emit('restriction:created', item);
      notifications.add({ type: 'warning', title: 'Nova Restrição', message: `Restrição aberta: ${data.descricao}`, equipmentId: data.equipmentId });
      return item;
    },
    update(id, data) {
      const items = get(KEYS.restrictions);
      const idx = items.findIndex(r => r.id === id);
      if (idx === -1) return null;
      items[idx] = { ...items[idx], ...data, updatedAt: now() };
      set(KEYS.restrictions, items);
      events.emit('restriction:updated', items[idx]);
      return items[idx];
    },
    close(id, resolution) {
      return this.update(id, { status: 'Fechada', resolution, closedAt: now() });
    },
    delete(id) { 
      set(KEYS.restrictions, get(KEYS.restrictions).filter(r => r.id !== id)); 
      deleteFromSupabase(KEYS.restrictions, id);
    }
  };

  // ==================== COSTS ====================
  const costs = {
    list: (equipmentId) => {
      const eqFilter = equipmentId || window.GlobalEqFilter;
      return get(KEYS.costs).filter(c => !eqFilter || c.equipmentId === eqFilter);
    },
    getAll: () => {
      const eqFilter = window.GlobalEqFilter;
      return get(KEYS.costs).filter(c => !eqFilter || c.equipmentId === eqFilter);
    },
    create(data) {
      const items = get(KEYS.costs);
      const item = { id: uid('cs'), ...data, createdAt: now() };
      items.push(item);
      set(KEYS.costs, items);
      Auth.addAuditLog('CREATE_COST', `Custo registrado: ${data.descricao}`, data);
      events.emit('cost:created', item);
      return item;
    },
    update(id, data) {
      const items = get(KEYS.costs);
      const idx = items.findIndex(c => c.id === id);
      if (idx === -1) return null;
      items[idx] = { ...items[idx], ...data };
      set(KEYS.costs, items);
      return items[idx];
    },
    delete(id) { 
      set(KEYS.costs, get(KEYS.costs).filter(c => c.id !== id)); 
      deleteFromSupabase(KEYS.costs, id);
    }
  };

  // ==================== LESSONS LEARNED ====================
  const lessons = {
    list: () => {
      const eqFilter = window.GlobalEqFilter;
      return get(KEYS.lessons).filter(l => !eqFilter || l.equipmentId === eqFilter);
    },
    get: id => get(KEYS.lessons).find(l => String(l.id) === String(id)),
    create(data) {
      const items = get(KEYS.lessons);
      const item = { id: uid('ll'), ...data, createdAt: now() };
      items.push(item);
      set(KEYS.lessons, items);
      Auth.addAuditLog('CREATE_LESSON', `Lição aprendida registrada`, data);
      return item;
    },
    update(id, data) {
      const items = get(KEYS.lessons);
      const idx = items.findIndex(l => String(l.id) === String(id));
      if (idx === -1) return null;
      items[idx] = { ...items[idx], ...data };
      set(KEYS.lessons, items);
      return items[idx];
    },
    delete(id) { 
      set(KEYS.lessons, get(KEYS.lessons).filter(l => String(l.id) !== String(id))); 
      deleteFromSupabase(KEYS.lessons, id);
    },
    search(query) {
      const q = query.toLowerCase();
      return get(KEYS.lessons).filter(l =>
        l.problema?.toLowerCase().includes(q) ||
        l.solucao?.toLowerCase().includes(q) ||
        l.equipmentTipo?.toLowerCase().includes(q) ||
        l.disciplina?.toLowerCase().includes(q)
      );
    }
  };

  // ==================== NOTIFICATIONS ====================
  const notifications = {
    list: () => get(KEYS.notifications),
    unreadCount: () => get(KEYS.notifications).filter(n => !n.read).length,
    add(data) {
      const items = get(KEYS.notifications);
      const item = { id: uid('nt'), ...data, read: false, createdAt: now() };
      items.unshift(item);
      if (items.length > 200) items.splice(200);
      set(KEYS.notifications, items);
      events.emit('notification:new', item);
      return item;
    },
    markRead(id) {
      const items = get(KEYS.notifications);
      const idx = items.findIndex(n => n.id === id);
      if (idx !== -1) { items[idx].read = true; set(KEYS.notifications, items); }
    },
    markAllRead() {
      const items = get(KEYS.notifications).map(n => ({ ...n, read: true }));
      set(KEYS.notifications, items);
      events.emit('notification:allRead', null);
    },
    delete(id) { 
      set(KEYS.notifications, get(KEYS.notifications).filter(n => n.id !== id)); 
      deleteFromSupabase(KEYS.notifications, id);
    }
  };

  // ==================== SETTINGS ====================
  const settings = {
    get: () => getObj(KEYS.settings),
    set: (data) => set(KEYS.settings, { ...getObj(KEYS.settings), ...data }),
    getVal: (key, def) => { const s = getObj(KEYS.settings); return s[key] !== undefined ? s[key] : def; }
  };

  // ==================== KPI CALCULATIONS ====================
  function isMonth(dStr, mPrefix) {
    if(!dStr) return false;
    if(String(dStr).startsWith(mPrefix)) return true;
    if(String(dStr).includes('/')) {
      const p = String(dStr).split('/');
      if(p.length===3 && p[2]+'-'+p[1].padStart(2,'0') === mPrefix) return true;
    }
    try {
      const d = new Date(dStr);
      if(!isNaN(d) && d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0') === mPrefix) return true;
    }catch(e){}
    return false;
  }

  const kpi = {
    getEquipmentStats(monthPrefix) {
      let eqs = equipment.list();
      let allTasks = tasks.getAll();
      let allParts = parts.getAll();
      let allRestrictions = restrictions.getAll();
      const today = new Date().toISOString().slice(0, 10);

      if (monthPrefix) {
        // Filter equipments to those with release planned for this month or released this month
        eqs = eqs.filter(e => isMonth(e.dataLiberacaoPlanejada, monthPrefix) || isMonth(e.dataLiberacaoAtual, monthPrefix) || isMonth(e.dataFim, monthPrefix));
        
        // Filter tasks to those created or updated this month
        allTasks = allTasks.filter(t => isMonth(t.createdAt, monthPrefix) || isMonth(t.dataFim, monthPrefix));
      }

      return {
        total: eqs.length,
        emManutencao: eqs.filter(e => e.status === 'Em Manutenção').length,
        liberados: eqs.filter(e => e.status === 'Liberado').length,
        atrasados: eqs.filter(e => e.status === 'Em Manutenção' && e.dataLiberacaoPlanejada && e.dataLiberacaoPlanejada < today).length,
        aguardandoPecas: eqs.filter(e => allParts.some(p => p.equipmentId === e.id && ['Solicitada','Comprada','Em Transporte'].includes(p.status))).length,
        bloqueados: eqs.filter(e => e.status === 'Paralisado' || e.status === 'Falta de Peças' || e.status === 'Falta de Mão de Obra' || e.status === 'Falta de Verba' || e.status === 'Aguardando Verba').length,
        totalTarefas: allTasks.length,
        concluidas: allTasks.filter(t => t.status === 'Concluída').length,
        pendentes: allTasks.filter(t => t.status !== 'Concluída').length,
        criticas: allTasks.filter(t => t.critico).length,
        restricoesAbertas: allRestrictions.filter(r => r.status === 'Aberta').length,
        horasPlanejadas: allTasks.reduce((s, t) => s + (parseFloat(t.horasPlanejadas) || 0), 0),
        horasRealizadas: allTasks.reduce((s, t) => s + (parseFloat(t.horasRealizadas) || 0), 0),
        pctAvancoGeral: (() => {
          const total = allTasks.length;
          if (!total) return 0;
          const sum = allTasks.reduce((s, t) => s + (t.pctExecutado || 0), 0);
          return Math.round(sum / total);
        })(),
        aderencia: (() => {
          const completed = allTasks.filter(t => t.status === 'Concluída');
          if (!completed.length) return 100;
          const onTime = completed.filter(t => !t.dataRealTermino || !t.dataPlanejadaTermino || t.dataRealTermino <= t.dataPlanejadaTermino);
          return Math.round((onTime.length / completed.length) * 100);
        })()
      };
    },

    getMTBF(equipmentId) {
      const timelines = equipmentId
        ? (equipment.get(equipmentId)?.timeline || [])
        : equipment.list().flatMap(e => e.timeline || []);
      const maintenances = timelines.filter(t => t.tipo === 'LIBERACAO');
      if (maintenances.length < 2) return null;
      const intervals = [];
      for (let i = 1; i < maintenances.length; i++) {
        const diff = new Date(maintenances[i].timestamp) - new Date(maintenances[i-1].timestamp);
        intervals.push(diff / (1000 * 60 * 60 * 24));
      }
      return (intervals.reduce((a, b) => a + b, 0) / intervals.length).toFixed(1);
    },

    getMTTR(equipmentId) {
      const timelines = equipmentId
        ? (equipment.get(equipmentId)?.timeline || [])
        : equipment.list().flatMap(e => e.timeline || []);
      const starts = timelines.filter(t => t.tipo === 'ENTRADA');
      const ends   = timelines.filter(t => t.tipo === 'LIBERACAO');
      const pairs = Math.min(starts.length, ends.length);
      if (!pairs) return null;
      const times = [];
      for (let i = 0; i < pairs; i++) {
        const diff = new Date(ends[i].timestamp) - new Date(starts[i].timestamp);
        times.push(diff / (1000 * 60 * 60 * 24));
      }
      return (times.reduce((a, b) => a + b, 0) / times.length).toFixed(1);
    }
  };

  function recalculateEquipmentProgress(equipmentId) {
    if (!equipmentId) return;
    const allEqTasks = get(KEYS.tasks).filter(t => t.equipmentId === equipmentId);
    const allTasks = allEqTasks.filter(t => !t.parentId); // Only count main/standalone tasks
    const total = allTasks.length;
    let pct = 0;
    
    // Calculate max task end date for automatic prediction
    const taskDates = allTasks.map(t => t.dataReplanejada || t.dataPlanejadaTermino).filter(Boolean).sort();
    const maxTaskDate = taskDates.length > 0 ? taskDates[taskDates.length - 1] : null;

    if (total > 0) {
      const sum = allTasks.reduce((s, t) => s + (t.pctExecutado || 0), 0);
      pct = Math.round(sum / total);
    }
    
    const items = get(KEYS.equipment);
    const idx = items.findIndex(e => e.id === equipmentId);
    if (idx !== -1) {
      let changed = false;
      if (items[idx].pctAvanco !== pct) {
        items[idx].pctAvanco = pct;
        changed = true;
      }

      let status = items[idx].status;
      if (pct === 100 && status !== 'Liberado') {
        status = 'Aguardando Liberação';
      }
      // NUNCA reverte automaticamente um equipamento que já foi "Liberado" de volta para "Em Manutenção"
      // pois os usuários podem querer mantê-lo liberado mesmo se adicionarem novas tarefas menores.
      
      if (items[idx].status !== status) {
        items[idx].status = status;
        items[idx]._statusUpdatedAt = now();
        changed = true;
      }

      if (maxTaskDate && items[idx].dataLiberacaoAtual !== maxTaskDate && status !== 'Liberado') {
        items[idx].dataLiberacaoAtual = maxTaskDate;
        changed = true;
      }
      
      if (changed) {
        items[idx].updatedAt = now();
        set(KEYS.equipment, items);
        if (window.events && window.events.emit) {
          window.events.emit('equipment:updated', items[idx]);
        }
      }
    }
  }

  // Run on startup to ensure existing data is consistent
  try {
    setTimeout(() => {
      // Seeding default lessons learned (somente para GEOSOL, preservando outras empresas)
      const allLessons = getRaw(KEYS.lessons);
      const geosolLessons = allLessons.filter(l => getItemEmpresa(l) === 'GEOSOL');
      if (geosolLessons.length === 0) {
        const seedLessons = [
          {
            id: 'll-seed-1',
            empresa: 'GEOSOL',
            disciplina: 'Mecânica',
            equipmentTipo: 'Sondas de Pesquisas',
            problema: 'Vazamento crônico no retentor da bomba de lama principal durante operação sob alta rotação.',
            solucao: 'Substituição do retentor original por um modelo de duplo lábio de viton, mais resistente a calor e atrito.',
            recomendacao: 'Adotar o retentor de viton como padrão em todas as preventivas de 250 horas da bomba de lama.',
            tempoPerdido: 2,
            createdAt: new Date(Date.now() - 15 * 86400000).toISOString()
          },
          {
            id: 'll-seed-2',
            empresa: 'GEOSOL',
            disciplina: 'Caldeiraria',
            equipmentTipo: 'Sondas Poços',
            problema: 'Desgaste prematuro e empenamento nos braços oscilantes devido a vibração excessiva no terreno rochoso.',
            solucao: 'Reforço estrutural dos braços com chapas de aço carbono 1045 de 1/2 polegada nas laterais.',
            recomendacao: 'Inspecionar trincas com ensaio de líquido penetrante a cada 500 horas de perfuração.',
            tempoPerdido: 3,
            createdAt: new Date(Date.now() - 10 * 86400000).toISOString()
          }
        ];
        setRaw(KEYS.lessons, [...allLessons, ...seedLessons]);
      }

      const eqs = getRaw(KEYS.equipment);
      const allTasksRaw = getRaw(KEYS.tasks);
      let changed = false;
      eqs.forEach(e => {
        // Seeding default timeline events
        if (!e.timeline || e.timeline.length === 0) {
          if (e.codigo === 'SSM-288') {
            e.timeline = [
              { id: 'tl-ssm-1', tipo: 'ENTRADA', titulo: 'Entrada em Manutenção', descricao: 'Equipamento deu entrada na oficina de BHZ para manutenção corretiva periódica.', timestamp: new Date(Date.now() - 3 * 86400000).toISOString(), responsavel: 'Sistema' },
              { id: 'tl-ssm-2', tipo: 'INICIO', titulo: 'Início dos Trabalhos', descricao: 'Abertura da OS-88220 e início da lavagem preliminar para diagnóstico estrutural.', timestamp: new Date(Date.now() - 2 * 86400000).toISOString(), responsavel: 'Sistema' },
              { id: 'tl-ssm-3', tipo: 'DEFEITO', titulo: 'Defeito Identificado', descricao: 'Trinca estrutural detectada na torre de içamento principal. Requer solda especial.', timestamp: new Date(Date.now() - 1 * 86400000).toISOString(), responsavel: 'Sistema' }
            ];
            changed = true;
          } else if (e.codigo === 'BHZ-001') {
            e.timeline = [
              { id: 'tl-bhz-1', tipo: 'ENTRADA', titulo: 'Entrada em Manutenção', descricao: 'Equipamento posicionado no box 3 para revisão do sistema hidráulico e troca de mangueiras.', timestamp: new Date(Date.now() - 4 * 86400000).toISOString(), responsavel: 'Sistema' },
              { id: 'tl-bhz-2', tipo: 'PECA_SOLICITADA', titulo: 'Falta de Peça Registrada', descricao: 'Solicitada mangueira de alta pressão 3/4 via S.A. 45290. Aguardando entrega do almoxarifado.', timestamp: new Date(Date.now() - 3 * 86400000).toISOString(), responsavel: 'Sistema' }
            ];
            changed = true;
          }
        }

        const allEqTasks = allTasksRaw.filter(t => t.equipmentId === e.id);
        const eqTasks = allEqTasks.filter(t => !t.parentId);
        const total = eqTasks.length;
        let pct = 0;
        if (total > 0) {
          const sum = eqTasks.reduce((s, t) => s + (t.pctExecutado || 0), 0);
          pct = Math.round(sum / total);
        }
        if (e.pctAvanco !== pct) {
          e.pctAvanco = pct;
          changed = true;
        }
      });
      if (changed) {
        setRaw(KEYS.equipment, eqs);
      }
    }, 1000);
  } catch (e) {
    console.error("Migration error:", e);
  }

  // Seed workforce if missing (for GEOSOL clients only, preserving REDE/other companies)
  setTimeout(() => {
    try {
      let currentWf = getRaw(KEYS.workforce) || [];
      let updatedAny = false;
      
      // Ensure all existing workers have an ID to prevent Supabase sync crashes
      currentWf.forEach(w => {
         if (!w.id) {
            w.id = window.DB.uid ? window.DB.uid('wf') : `wf-${Date.now()}-${Math.random()}`;
            if (!w.currentState) {
               w.currentState = 'Ocioso';
               w.currentTaskId = null;
            }
            updatedAny = true;
         }
      });
      
      let seeded = false;
      if (INITIAL_DATA[KEYS.workforce]) {
        INITIAL_DATA[KEYS.workforce].forEach(seed => {
          if (!currentWf.find(w => w.matricula === seed.matricula && getItemEmpresa(w) === 'GEOSOL')) {
             seed.id = seed.id || window.DB.uid('wf');
             currentWf.push({ ...seed, empresa: 'GEOSOL', currentState: 'Ocioso', currentTaskId: null, currentPauseReason: '', currentActionStartTime: null });
             seeded = true;
          }
        });
        if (seeded || updatedAny) {
          localStorage.setItem(KEYS.workforce, JSON.stringify(currentWf));
          if (window.DB && DB.syncToSupabase) DB.syncToSupabase(KEYS.workforce, currentWf);
        }
      }
    } catch(e) {}
  }, 1000);

  const solicitacoes = {
    list: () => get(KEYS.solicitacoes),
    add: (data) => { const s = get(KEYS.solicitacoes); s.push({ ...data, createdAt: now() }); set(KEYS.solicitacoes, s); },
    update: (id, updates) => { let s = get(KEYS.solicitacoes); const i = s.findIndex(r => r && r.id === id); if (i !== -1) { s[i] = { ...s[i], ...updates, updatedAt: now() }; set(KEYS.solicitacoes, s); } },
    delete: (id) => { const s = get(KEYS.solicitacoes); set(KEYS.solicitacoes, s.filter(r => r && r.id !== id)); }
  };

  const manuals = {
    list: () => get(KEYS.manuals),
    add: (data) => {
      const m = get(KEYS.manuals);
      m.push({ ...data, createdAt: now() });
      return set(KEYS.manuals, m);
    },
    update: (id, updates) => { let m = get(KEYS.manuals); const i = m.findIndex(r => r && r.id === id); if (i !== -1) { m[i] = { ...m[i], ...updates, updatedAt: now() }; set(KEYS.manuals, m); } },
    delete: (id) => { const m = get(KEYS.manuals); set(KEYS.manuals, m.filter(r => r && r.id !== id)); }
  };

  const manualFolders = {
    list: () => get(KEYS.manualFolders),
    add: (data) => { const m = get(KEYS.manualFolders); m.push({ ...data, createdAt: now() }); set(KEYS.manualFolders, m); },
    update: (id, updates) => { let m = get(KEYS.manualFolders); const i = m.findIndex(r => r && r.id === id); if (i !== -1) { m[i] = { ...m[i], ...updates, updatedAt: now() }; set(KEYS.manualFolders, m); } },
    delete: (id) => { const m = get(KEYS.manualFolders); set(KEYS.manualFolders, m.filter(r => r && r.id !== id)); }
  };

  const meetingTasks = {
    list: () => get(KEYS.meetingTasks),
    add: (data) => { const m = get(KEYS.meetingTasks); m.push({ ...data, createdAt: now() }); set(KEYS.meetingTasks, m); },
    update: (id, updates) => { let m = get(KEYS.meetingTasks); const i = m.findIndex(r => r && r.id === id); if (i !== -1) { m[i] = { ...m[i], ...updates, updatedAt: now() }; set(KEYS.meetingTasks, m); } },
    delete: (id) => { const m = get(KEYS.meetingTasks); set(KEYS.meetingTasks, m.filter(r => r && r.id !== id)); }
  };

  const followupTasks = {
    list: () => get(KEYS.followupTasks),
    add: (data) => { const m = get(KEYS.followupTasks); m.push({ ...data, createdAt: now() }); set(KEYS.followupTasks, m); },
    update: (id, updates) => { let m = get(KEYS.followupTasks); const i = m.findIndex(r => r && r.id === id); if (i !== -1) { m[i] = { ...m[i], ...updates, updatedAt: now() }; set(KEYS.followupTasks, m); } },
    delete: (id) => { const m = get(KEYS.followupTasks); set(KEYS.followupTasks, m.filter(r => r && r.id !== id)); }
  };

  const vacations = {
    list: () => get(KEYS.vacations),
    add: (data) => { const m = get(KEYS.vacations); m.push({ ...data, createdAt: now() }); set(KEYS.vacations, m); },
    update: (id, updates) => { let m = get(KEYS.vacations); const i = m.findIndex(r => r && r.id === id); if (i !== -1) { m[i] = { ...m[i], ...updates, updatedAt: now() }; set(KEYS.vacations, m); } },
    delete: (id) => { const m = get(KEYS.vacations); set(KEYS.vacations, m.filter(r => r && r.id !== id)); }
  };

  const assets = {
    list: () => get(KEYS.assets),
    add: (data) => { const a = get(KEYS.assets); a.push({ ...data, createdAt: now() }); set(KEYS.assets, a); },
    update: (id, updates) => { let a = get(KEYS.assets); const i = a.findIndex(r => r && r.id === id); if (i !== -1) { a[i] = { ...a[i], ...updates, updatedAt: now() }; set(KEYS.assets, a); } },
    delete: (id) => { const a = get(KEYS.assets); set(KEYS.assets, a.filter(r => r && r.id !== id)); }
  };

  // Auto-refresh polling desativado a pedido do usuario

  return {
    equipment, tasks, parts, workforce, timesheets, replannings, restrictions, costs, lessons, notifications, settings, kpi, solicitacoes, manuals, manualFolders, meetingTasks, followupTasks, vacations, assets, uid, now,
    getCollection: get, setCollection: set, getCurrentEmpresa,
    initSupabase, forceSyncAll, setGlobalEqFilter, syncToSupabase, deleteFromSupabase };
  } catch(err) {
    alert('Erro crítico ao inicializar o banco de dados (db.js): ' + err.message + '\n\n' + err.stack);
    return {};
  }
})();
