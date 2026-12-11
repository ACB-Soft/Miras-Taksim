import React, { useEffect, useMemo, useState } from 'react';
import { Heir, PartitionContractConfig, ProjectState } from '../types';
import {
  buildContractData,
  createDefaultContractConfig,
  formatDateFromInput,
  generateTmk676ContractText,
  generateTmk676ContractWordDoc,
  getContractMissingItems,
  toDateInputValue,
} from '../utils/partitionContractGenerator';
import {
  generateConditionalNotaryPowerOfAttorney,
  generateConditionalPoaWordDoc,
  generateFiiliTaksimSozlesmesi,
  generateFiiliTaksimWordDoc,
} from '../utils/notaryDocGenerator';
import { formatArea, formatCurrency } from '../utils/fractionEngine';
import { saveAs } from 'file-saver';
import {
  ScrollText,
  ShieldCheck,
  Compass,
  User,
  Users,
  Scale,
  Printer,
  Download,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  FileText,
  ChevronDown,
  ChevronUp,
  Calendar,
  MapPin,
} from 'lucide-react';

const TURKEY_PROVINCES = [
  'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya',
  'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik',
  'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum',
  'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir',
  'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul',
  'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kırıkkale',
  'Kırklareli', 'Kırşehir', 'Kilis', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa',
  'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye',
  'Rize', 'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak',
  'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak',
];

export type ContractDocumentTab = 'contract' | 'poa' | 'fiili_taksim';

interface ContractsAndNotaryModuleProps {
  project: ProjectState;
  initialTab?: ContractDocumentTab;
  onUpdateContractConfig: (config: PartitionContractConfig) => void;
  onUpdateHeirs: (heirs: Heir[]) => void;
  onNavigateToOptimization: () => void;
  onNavigateToHeirs: () => void;
}

export const ContractsAndNotaryModule: React.FC<ContractsAndNotaryModuleProps> = ({
  project,
  initialTab = 'contract',
  onUpdateContractConfig,
  onUpdateHeirs,
  onNavigateToOptimization,
  onNavigateToHeirs,
}) => {
  const { heirs, parcels, scenarios, selectedScenarioMode } = project;

  const activeScenario =
    selectedScenarioMode === 'pure_independent'
      ? scenarios.pure_independent
      : scenarios.sibling_consolidation;

  const parcelsWithSubAreas = useMemo(
    () => parcels.filter((p) => p.subUsageAreas && p.subUsageAreas.length > 0),
    [parcels]
  );

  const [activeTab, setActiveTab] = useState<ContractDocumentTab>(initialTab);
  const [selectedHeirId, setSelectedHeirId] = useState<string>(heirs[0]?.id || '');
  const [selectedParcelId, setSelectedParcelId] = useState<string>(
    parcelsWithSubAreas[0]?.id || ''
  );

  // Collapsible sections in left editor column (single-screen layout)
  const [openSections, setOpenSections] = useState<{
    muris: boolean;
    parties: boolean;
    terms: boolean;
  }>({
    muris: true,
    parties: true,
    terms: true,
  });

  const [copied, setCopied] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Keep selections valid when project changes
  useEffect(() => {
    if (heirs.length > 0 && !heirs.some((h) => h.id === selectedHeirId)) {
      setSelectedHeirId(heirs[0].id);
    }
  }, [heirs, selectedHeirId]);

  useEffect(() => {
    if (parcelsWithSubAreas.length === 0) {
      if (activeTab === 'fiili_taksim') {
        setActiveTab('contract');
      }
      if (selectedParcelId !== '') {
        setSelectedParcelId('');
      }
    } else if (!parcelsWithSubAreas.some((p) => p.id === selectedParcelId)) {
      setSelectedParcelId(parcelsWithSubAreas[0].id);
    }
  }, [parcelsWithSubAreas, selectedParcelId, activeTab]);

  const config = useMemo(() => createDefaultContractConfig(project), [project]);
  const vm = useMemo(() => buildContractData(project, config), [project, config]);
  const missingAudit = useMemo(
    () => getContractMissingItems(project, config),
    [project, config]
  );

  const parcelLocations = useMemo(() => {
    const locs = new Set<string>();
    for (const p of parcels) {
      const joined = [p.ilce, p.il].filter(Boolean).join(' / ').trim();
      if (joined) locs.add(joined);
    }
    return Array.from(locs);
  }, [parcels]);

  const placeSuggestions = useMemo(() => {
    const set = new Set<string>(parcelLocations);
    if (config.sonYerlesimYeri?.trim()) {
      set.add(config.sonYerlesimYeri.trim());
    }
    return Array.from(set);
  }, [parcelLocations, config.sonYerlesimYeri]);

  const updateConfig = (patch: Partial<PartitionContractConfig>) => {
    onUpdateContractConfig({
      ...config,
      ...patch,
    });
  };

  const jumpToMissingField = (
    section: 'muris' | 'parties' | 'terms',
    inputId?: string
  ) => {
    setOpenSections((prev) => ({ ...prev, [section]: true }));
    if (inputId) {
      setTimeout(() => {
        const el = document.getElementById(inputId);
        el?.focus();
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  };

  const handleUpdateHeirField = (
    heirId: string,
    field: 'tcKimlik' | 'adres' | 'iban' | 'temsilTuru' | 'temsilciBilgisi',
    value: string
  ) => {
    let cleanValue = value;
    if (field === 'tcKimlik') {
      cleanValue = value.replace(/\D/g, '').slice(0, 11);
    } else if (field === 'iban') {
      cleanValue = value.toUpperCase().replace(/[^A-Z0-9\s]/g, '').slice(0, 32);
    }
    const nextHeirs = heirs.map((h) =>
      h.id === heirId ? { ...h, [field]: cleanValue } : h
    );
    onUpdateHeirs(nextHeirs);
  };

  const handleSyncMurisFromRoot = () => {
    updateConfig({
      murisAdSoyad: project.rootOwnerName || '',
    });
  };

  const toggleSection = (key: 'muris' | 'parties' | 'terms') => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Selected Heir for POA tab
  const selectedHeir = heirs.find((h) => h.id === selectedHeirId) || heirs[0];
  const poaAssignedParcels = useMemo(() => {
    if (!selectedHeir || !activeScenario) return [];
    const pIds = activeScenario.assignments[selectedHeir.id] || [];
    return parcels.filter((p) => pIds.includes(p.id));
  }, [selectedHeir, activeScenario, parcels]);

  const effectiveVekilName =
    config.vekilAdSoyad?.trim() || '[VEKİL TAYİN EDİLEN MİRASÇI ADI SOYADI / AVUKAT]';
  const poaOptions = {
    vekilTc: config.vekilTcKimlik,
    vekaletTarihi: config.vekaletTarihi,
    vekaletNoterlik: config.vekaletNoterlik,
  };
  const poaNotaryHeading = config.vekaletNoterlik?.trim()
    ? `T.C. ${config.vekaletNoterlik.trim().toLocaleUpperCase('tr-TR')} NOTERLİĞİ'NE`
    : "T.C. NOTERLİĞİ'NE";

  // Selected Parcel for Fiili Kullanım tab
  const targetSubParcel =
    parcelsWithSubAreas.find((p) => p.id === selectedParcelId) || parcelsWithSubAreas[0];

  // Unified Export Handlers (work for active tab)
  const getExportPayload = (): {
    filePrefix: string;
    txt: string;
    wordHtml: string;
  } | null => {
    const baseName = (project.projectName || 'Miras_Taksim')
      .replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ_ -]/g, '_');

    if (activeTab === 'contract') {
      return {
        filePrefix: `${baseName}_Miras_Taksim_Sozlesmesi`,
        txt: generateTmk676ContractText(project, config),
        wordHtml: generateTmk676ContractWordDoc(project, config),
      };
    }

    if (activeTab === 'poa') {
      if (!selectedHeir) return null;
      const safeHeir = selectedHeir.adSoyad.replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ_ -]/g, '_');
      return {
        filePrefix: `Vekaletname_${safeHeir}`,
        txt: generateConditionalNotaryPowerOfAttorney(
          selectedHeir,
          poaAssignedParcels,
          effectiveVekilName,
          poaOptions
        ),
        wordHtml: generateConditionalPoaWordDoc(
          selectedHeir,
          poaAssignedParcels,
          effectiveVekilName,
          poaOptions
        ),
      };
    }

    if (!targetSubParcel) return null;
    return {
      filePrefix: `Fiili_Kullanim_Ada_${targetSubParcel.ada}_Parsel_${targetSubParcel.parselNo}`,
      txt: generateFiiliTaksimSozlesmesi(
        targetSubParcel,
        targetSubParcel.subUsageAreas || [],
        heirs,
        config.fiiliTaksimTarihi
      ),
      wordHtml: generateFiiliTaksimWordDoc(
        targetSubParcel,
        targetSubParcel.subUsageAreas || [],
        heirs,
        config.fiiliTaksimTarihi
      ),
    };
  };

  const handleCopyText = async () => {
    setActionNotice(null);
    const payload = getExportPayload();
    if (!payload) {
      setActionNotice('Kopyalanacak belge içeriği bulunamadı.');
      return;
    }
    try {
      await navigator.clipboard.writeText(payload.txt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionNotice('Metin panoya kopyalanamadı. Tarayıcı iznini kontrol edin.');
    }
  };

  const handleDownloadTxt = () => {
    setActionNotice(null);
    const payload = getExportPayload();
    if (!payload) {
      setActionNotice('İndirilecek belge içeriği bulunamadı.');
      return;
    }
    const blob = new Blob([payload.txt], { type: 'text/plain;charset=utf-8' });
    saveAs(blob, `${payload.filePrefix}.txt`);
  };

  const handleDownloadWord = () => {
    setActionNotice(null);
    const payload = getExportPayload();
    if (!payload) {
      setActionNotice('İndirilecek Word belgesi oluşturulamadı.');
      return;
    }
    const blob = new Blob([payload.wordHtml], { type: 'application/msword;charset=utf-8' });
    saveAs(blob, `${payload.filePrefix}.doc`);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="p-6 space-y-5">
      {/* Top Header & Unified Export Toolbar - Hidden in Print */}
      <div className="no-print flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            Sözleşmeler ve Noter Taslakları
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            TMK md. 676 Miras Taksim Sözleşmesi, Şarta Bağlı Özel Vekâletname{parcelsWithSubAreas.length > 0 ? ' ve Alt KML Fiili Kullanım Sözleşmesini' : 'yi'} tek ekranda düzenleyip A4, PDF, Word (.doc) ve .TXT olarak alın.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyText}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copied ? 'Kopyalandı' : 'Metni Kopyala'}
          </button>

          <button
            type="button"
            onClick={handleDownloadTxt}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            <Download className="w-3.5 h-3.5" />
            .TXT
          </button>

          <button
            type="button"
            onClick={handleDownloadWord}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition"
          >
            <FileText className="w-3.5 h-3.5" />
            Word (.doc)
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" />
            Yazdır / PDF
          </button>
        </div>
      </div>

      {/* Document Center Tabs - Hidden in Print */}
      <div className="no-print flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('contract')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition ${
            activeTab === 'contract'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <ScrollText className="w-3.5 h-3.5" />
          1. Miras Taksim Sözleşmesi (TMK md. 676)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('poa')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition ${
            activeTab === 'poa'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          2. Şarta Bağlı Özel Vekâletname
        </button>

        {parcelsWithSubAreas.length > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab('fiili_taksim')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition ${
              activeTab === 'fiili_taksim'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            3. Fiili Kullanım Sözleşmesi ({parcelsWithSubAreas.length} Parsel)
          </button>
        )}
      </div>

      {actionNotice && (
        <div className="no-print p-3 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200">
          {actionNotice}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 1: SINGLE-SCREEN 2-COLUMN TMK MD. 676 CONTRACT WORKSPACE          */}
      {/* ===================================================================== */}
      {activeTab === 'contract' && (
        <div className="space-y-4">
          {!vm.hasActiveScenario && (
            <div className="no-print p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Taksim Dağıtım Senaryosu Henüz Hesaplanmadı</div>
                  <p className="text-[11px] opacity-90 mt-0.5">
                    Sözleşmedeki parsel paylaşım ve nakit ivaz tablolarının dolması için önce Taksim &amp; İvaz sekmesinde dağıtım oluşturun.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onNavigateToOptimization}
                className="shrink-0 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition whitespace-nowrap"
              >
                Taksim &amp; İvaz’a Git
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: COMPACT FORM CARDS (5 COLS) */}
            <div className="xl:col-span-5 no-print space-y-3">
              {/* Card A: Muris & Veraset */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('muris')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Muris &amp; Veraset İlamı Künyesi
                  </span>
                  {openSections.muris ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {openSections.muris && (
                  <div className="p-4 space-y-3">
                    {project.rootOwnerName &&
                      project.rootOwnerName !== '1. Kuşak Mülk Sahibi' && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={handleSyncMurisFromRoot}
                            className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            1. Kuşak Malikten Al ({project.rootOwnerName})
                          </button>
                        </div>
                      )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Mirasbırakan (Muris) Adı Soyadı
                        </label>
                        <input
                          id="contract-muris-name"
                          type="text"
                          value={config.murisAdSoyad}
                          onChange={(e) => updateConfig({ murisAdSoyad: e.target.value })}
                          placeholder="Örn: Ahmet Yılmaz"
                          className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Muris T.C. Kimlik No (Opsiyonel)
                        </label>
                        <input
                          id="contract-muris-tc"
                          type="text"
                          inputMode="numeric"
                          maxLength={11}
                          value={config.murisTcKimlik || ''}
                          onChange={(e) =>
                            updateConfig({
                              murisTcKimlik: e.target.value.replace(/\D/g, '').slice(0, 11),
                            })
                          }
                          placeholder="11 haneli T.C. Kimlik"
                          className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Vefat Tarihi
                        </label>
                        <input
                          id="contract-vefat-date"
                          type="date"
                          value={toDateInputValue(config.vefatTarihi)}
                          onChange={(e) =>
                            updateConfig({ vefatTarihi: formatDateFromInput(e.target.value) })
                          }
                          className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Doğum Tarihi (Opsiyonel)
                        </label>
                        <input
                          type="date"
                          value={toDateInputValue(config.murisDogumTarihi)}
                          onChange={(e) =>
                            updateConfig({
                              murisDogumTarihi: formatDateFromInput(e.target.value),
                            })
                          }
                          className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Anne / Baba Adı (Opsiyonel)
                        </label>
                        <input
                          type="text"
                          value={config.murisAnneBabaAdi || ''}
                          onChange={(e) => updateConfig({ murisAnneBabaAdi: e.target.value })}
                          placeholder="Mehmet - Fatma"
                          className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Son Yerleşim Yeri
                        </label>
                        <input
                          id="contract-son-yerlesim"
                          type="text"
                          list="contract-province-suggestions"
                          value={config.sonYerlesimYeri || ''}
                          onChange={(e) => updateConfig({ sonYerlesimYeri: e.target.value })}
                          placeholder="İlçe / İl yazın veya seçin"
                          className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        />
                        {parcelLocations.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {parcelLocations.map((loc) => (
                              <button
                                key={loc}
                                type="button"
                                onClick={() => updateConfig({ sonYerlesimYeri: loc })}
                                className="px-1.5 py-0.5 text-[10px] rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                {loc}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="sm:col-span-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-2">
                          Mirasçılık Belgesi (Veraset İlamı)
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            id="contract-veraset-makam"
                            type="text"
                            value={config.verasetMakami || ''}
                            onChange={(e) => updateConfig({ verasetMakami: e.target.value })}
                            placeholder="Sulh Hukuk / Noterlik"
                            className="sm:col-span-3 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                          />
                          <input
                            id="contract-veraset-no"
                            type="text"
                            value={config.verasetBelgeNo || ''}
                            onChange={(e) => updateConfig({ verasetBelgeNo: e.target.value })}
                            placeholder="Esas / Yevmiye No"
                            className="sm:col-span-2 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                          />
                          <input
                            type="date"
                            value={toDateInputValue(config.verasetTarihi)}
                            onChange={(e) =>
                              updateConfig({ verasetTarihi: formatDateFromInput(e.target.value) })
                            }
                            title="Veraset İlamı Tarihi"
                            className="p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Card B: Taraf Mirasçılar (T.C. & Adres) */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('parties')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Taraf Mirasçılar ({heirs.length} Kişi)
                  </span>
                  {openSections.parties ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {openSections.parties && (
                  <div className="p-4 space-y-3">
                    {heirs.length === 0 ? (
                      <div className="p-4 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
                        <div className="text-xs text-slate-500">Projede mirasçı kaydı yok.</div>
                        <button
                          type="button"
                          onClick={onNavigateToHeirs}
                          className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                        >
                          Veraset &amp; Malikler’e Git
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                        {heirs.map((heir, idx) => {
                          const repType = heir.temsilTuru || 'asaleten';
                          return (
                            <div
                              key={heir.id}
                              className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-slate-900 dark:text-slate-100">
                                  {idx + 1}. {heir.adSoyad}
                                </span>
                                <span className="font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400 text-[11px]">
                                  Pay: {heir.hisseOrani}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={11}
                                  value={heir.tcKimlik || ''}
                                  onChange={(e) =>
                                    handleUpdateHeirField(heir.id, 'tcKimlik', e.target.value)
                                  }
                                  placeholder="T.C. Kimlik No (11 hane)"
                                  className="sm:col-span-5 p-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100"
                                />
                                <input
                                  type="text"
                                  value={heir.adres || ''}
                                  onChange={(e) =>
                                    handleUpdateHeirField(heir.id, 'adres', e.target.value)
                                  }
                                  placeholder="Tebligat Adresi"
                                  className="sm:col-span-7 p-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                                />
                                <select
                                  value={repType}
                                  onChange={(e) =>
                                    handleUpdateHeirField(heir.id, 'temsilTuru', e.target.value)
                                  }
                                  title="Katılım / Temsil Şekli"
                                  className="sm:col-span-5 p-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                                >
                                  <option value="asaleten">Asaleten (Kendi Adına)</option>
                                  <option value="vekaleten">Vekaleten (Vekil İle)</option>
                                  <option value="velayeten">Velayeten (Veli İle)</option>
                                  <option value="vesayeten">Vesayeten (Vasi İle)</option>
                                </select>
                                <input
                                  type="text"
                                  value={heir.iban || ''}
                                  onChange={(e) =>
                                    handleUpdateHeirField(heir.id, 'iban', e.target.value)
                                  }
                                  placeholder="IBAN (Opsiyonel · İvaz Alacağı)"
                                  className="sm:col-span-7 p-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100"
                                />
                                {repType !== 'asaleten' && (
                                  <input
                                    type="text"
                                    value={heir.temsilciBilgisi || ''}
                                    onChange={(e) =>
                                      handleUpdateHeirField(
                                        heir.id,
                                        'temsilciBilgisi',
                                        e.target.value
                                      )
                                    }
                                    placeholder={
                                      repType === 'vekaleten'
                                        ? 'Vekil Adı Soyadı & Noterlik/Yevmiye No'
                                        : repType === 'velayeten'
                                        ? 'Veli Adı Soyadı & T.C. Kimlik No'
                                        : 'Vasi Adı Soyadı & Sulh Hukuk İzin Karar No'
                                    }
                                    className="sm:col-span-12 p-1.5 text-xs rounded border border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/20 text-slate-900 dark:text-slate-100"
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <label className="flex items-start gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs cursor-pointer">
                      <input
                        id="contract-tmk-onay"
                        type="checkbox"
                        checked={config.tumMirascilarOnayi}
                        onChange={(e) =>
                          updateConfig({ tumMirascilarOnayi: e.target.checked })
                        }
                        className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug">
                        <strong className="text-slate-900 dark:text-slate-100">
                          TMK md. 676 Teyidi:
                        </strong>{' '}
                        Veraset ilamındaki tüm mirasçıların eksiksiz listelendiğini onaylıyorum.
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {/* Card C: Noterlik, Kapsam, Teslim ve Yer/Tarih */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleSection('terms')}
                  className="w-full px-4 py-3 flex items-center justify-between text-left bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800"
                >
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Scale className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Noterlik, Kapsam, Teslim ve Yer/Tarih
                  </span>
                  {openSections.terms ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>

                {openSections.terms && (
                  <div className="p-4 space-y-3">
                    <div className="p-2.5 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30">
                      <div className="text-[11px] font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        Noter Onaylı Sözleşme Şekli (TMK md. 676 &amp; TST md. 20/b)
                      </div>
                      <p className="text-[10.5px] text-blue-800/90 dark:text-blue-300/90 mt-0.5 leading-snug">
                        Sözleşme doğrudan tapu tescili ve icra edilebilirlik için münhasıran Noter Onaylı usulde hazırlanır.
                      </p>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Düzenleyen Noterlik
                      </label>
                      <input
                        id="contract-noterlik"
                        type="text"
                        value={config.noterlikMakami || ''}
                        onChange={(e) => updateConfig({ noterlikMakami: e.target.value })}
                        placeholder="Örn: Kadıköy 4. Noterliği"
                        className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Taksim Kapsamı (Madde 2.2)
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => updateConfig({ taksimKapsami: 'kismi_taksim' })}
                          className={`p-2 rounded-lg border text-left transition ${
                            (config.taksimKapsami || 'kismi_taksim') === 'kismi_taksim'
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            Kısmi Taksim
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            Yalnızca listeli taşınmazlar (sair haklar saklı)
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateConfig({ taksimKapsami: 'tam_tereke' })}
                          className={`p-2 rounded-lg border text-left transition ${
                            config.taksimKapsami === 'tam_tereke'
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                          }`}
                        >
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            Tüm Tereke Taksimi
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            Nihai tasfiye ve karşılıklı tam ibra
                          </div>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        İvaz Ödeme Vadesi / Koşulu (Madde 3.2)
                      </label>
                      <input
                        type="text"
                        value={config.ivazOdemeVadesi || ''}
                        onChange={(e) => updateConfig({ ivazOdemeVadesi: e.target.value })}
                        placeholder="Örn: Tapu devir ve tescil işlemlerinden en geç 3 (üç) iş günü önce"
                        className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                          Zilyetlik Teslim Esası (Madde 6.1)
                        </label>
                        <select
                          value={config.teslimEsasi || 'tescil_aninda'}
                          onChange={(e) =>
                            updateConfig({
                              teslimEsasi: e.target.value as PartitionContractConfig['teslimEsasi'],
                            })
                          }
                          className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        >
                          <option value="tescil_aninda">Tapu Tescili İle Birlikte</option>
                          <option value="imza_aninda">Noter İmza Tarihinde</option>
                          <option value="ozel_tarih">Belirli Bir Tarihte</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                          Harç ve Masraf Paylaşımı (Madde 6.2)
                        </label>
                        <select
                          value={config.masrafPaylasimSekli}
                          onChange={(e) =>
                            updateConfig({
                              masrafPaylasimSekli: e.target.value as PartitionContractConfig['masrafPaylasimSekli'],
                            })
                          }
                          className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        >
                          <option value="hisse_orani">Miras Payları Oranında</option>
                          <option value="esit">Tüm Mirasçılar Arasında Eşit</option>
                          <option value="alan_odeyecek">Taşınmazı İktisap Eden Öder</option>
                        </select>
                      </div>

                      {config.teslimEsasi === 'ozel_tarih' && (
                        <div className="sm:col-span-2">
                          <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                            Fiili Zilyetlik Teslim Tarihi
                          </label>
                          <input
                            id="contract-teslim-tarihi"
                            type="date"
                            value={toDateInputValue(config.teslimTarihi)}
                            onChange={(e) =>
                              updateConfig({
                                teslimTarihi: formatDateFromInput(e.target.value),
                              })
                            }
                            className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <datalist id="contract-province-suggestions">
                        {TURKEY_PROVINCES.map((prov) => (
                          <option key={prov} value={prov} />
                        ))}
                      </datalist>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-blue-600" />
                              Düzenleme Yeri
                            </label>
                            {config.duzenlemeYeri && (
                              <button
                                type="button"
                                onClick={() => updateConfig({ duzenlemeYeri: '' })}
                                className="text-[10px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                              >
                                Temizle
                              </button>
                            )}
                          </div>
                          <input
                            id="contract-duzenleme-yeri"
                            type="text"
                            list="contract-province-suggestions"
                            value={config.duzenlemeYeri || ''}
                            onChange={(e) => updateConfig({ duzenlemeYeri: e.target.value })}
                            placeholder="İlçe / İl yazın veya il seçin"
                            className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                          />
                          {placeSuggestions.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {placeSuggestions.map((loc) => (
                                <button
                                  key={loc}
                                  type="button"
                                  onClick={() => updateConfig({ duzenlemeYeri: loc })}
                                  className={`px-2 py-0.5 text-[10px] rounded border transition ${
                                    config.duzenlemeYeri === loc
                                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-semibold'
                                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {loc}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-blue-600" />
                              Düzenleme Tarihi
                            </label>
                            <div className="flex items-center gap-2 text-[10px]">
                              <button
                                type="button"
                                onClick={() => {
                                  const now = new Date();
                                  const todayStr = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
                                  updateConfig({ duzenlemeTarihi: todayStr });
                                }}
                                className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                              >
                                Bugün
                              </button>
                              {config.duzenlemeTarihi && (
                                <button
                                  type="button"
                                  onClick={() => updateConfig({ duzenlemeTarihi: '' })}
                                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                >
                                  Temizle
                                </button>
                              )}
                            </div>
                          </div>
                          <input
                            id="contract-duzenleme-tarihi"
                            type="date"
                            value={toDateInputValue(config.duzenlemeTarihi)}
                            onChange={(e) =>
                              updateConfig({
                                duzenlemeTarihi: formatDateFromInput(e.target.value),
                              })
                            }
                            className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                        Özel Şart / Teslim Notu (Opsiyonel)
                      </label>
                      <textarea
                        rows={2}
                        value={config.ozelNot || ''}
                        onChange={(e) => updateConfig({ ozelNot: e.target.value })}
                        placeholder="Örn: Mevcut mahsul hasat sonuna kadar mevcut zilyette kalacaktır..."
                        className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: LIVE A4 DOCUMENT PREVIEW (7 COLS) */}
            <div className="xl:col-span-7 space-y-3">
              {missingAudit.items.length > 0 ? (
                <div className="no-print p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      Sözleşmede Girilmesi Gereken Eksik Bilgiler
                    </span>
                    <span className="font-mono font-semibold text-[10.5px]">
                      {missingAudit.completedCount}/{missingAudit.totalChecks} Tamamlandı
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {missingAudit.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => jumpToMissingField(item.section, item.inputId)}
                        className="px-2 py-0.5 rounded-md border border-amber-300 dark:border-amber-800 bg-white/80 dark:bg-slate-900/60 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[10.5px] font-medium transition"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="no-print p-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-[11px] text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                  <span className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Sözleşme için tüm zorunlu taraf, muris ve yer/tarih bilgileri eksiksiz girildi.
                  </span>
                  <span className="font-mono font-semibold text-[10.5px]">
                    {missingAudit.completedCount}/{missingAudit.totalChecks}
                  </span>
                </div>
              )}

              <article className="print-contract-sheet bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-10 space-y-5 text-[12.5px] leading-relaxed">
                <header className="text-center border-b border-slate-300 dark:border-slate-700 pb-4 space-y-1">
                  <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
                    {vm.title}
                  </h2>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {vm.subtitle}
                  </p>
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-[11px] border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/60 dark:bg-slate-800/40 print:bg-white">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Düzenleme Şekli</span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {vm.sozlesmeSekliLabel}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Düzenleyen Noterlik</span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {vm.noterlikStr}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Taksim Kapsamı</span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {vm.kapsamLabel}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">Yer ve Tarih</span>
                    <strong className="text-slate-900 dark:text-slate-100">
                      {vm.duzenlemeYeriStr} — {vm.duzenlemeTarihiStr}
                    </strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-slate-500 block text-[10px]">Toplam Tereke / Nakit İvaz</span>
                    <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {vm.totalPortfolioStr} / {vm.totalIvazStr}
                    </strong>
                  </div>
                </div>

                <section className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                    MADDE 1: TARAFLAR, MİRASBIRAKAN (MURİS) VE MİRASÇILIK BELGESİ BİLGİLERİ
                  </h3>
                  <p>
                    <strong>1.1. Mirasbırakan (Muris):</strong> {vm.vefatTarihiStr} tarihinde vefat eden, son yerleşim yeri {vm.sonYerlesimStr} olan muris <strong>{vm.murisAdSoyad}</strong>
                    {vm.murisKimlikDetay ? ` (${vm.murisKimlikDetay})` : ''} hakkında tanzim edilen {vm.verasetBilgisiStr} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik, temsil ve tebligat bilgileriyle taraf olarak yer almaktadır:
                  </p>
                  <p>
                    <strong>1.2. Taraf Mirasçılar (Tüm Mirasçıların Eksiksiz Katılımı - TMK md. 676):</strong>
                  </p>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] border-collapse border border-slate-300 dark:border-slate-700">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center">No</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Adı Soyadı / Temsil</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 font-mono">T.C. No</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Tebligat Adresi / IBAN</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center font-mono">Pay</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Hak Ediş</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vm.parties.map((p) => (
                          <tr key={p.id}>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center font-mono tabular-nums">
                              {p.index}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                              <div className="font-semibold">{p.adSoyad}</div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {p.temsilOzet}
                              </div>
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 font-mono tabular-nums">
                              {p.tcKimlik}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                              <div>{p.adres}</div>
                              {p.iban && (
                                <div className="text-[10px] font-mono text-slate-600 dark:text-slate-400">
                                  IBAN: {p.iban}
                                </div>
                              )}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center font-mono tabular-nums font-bold">
                              {p.hisseOrani}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                              {p.hakEdilenStr}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                    MADDE 2: SÖZLEŞMENİN KONUSU, HUKUKİ NİTELİĞİ VE KAPSAMI
                  </h3>
                  <p>
                    <strong>2.1.</strong> İşbu sözleşmenin konusu; muris {vm.murisAdSoyad}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, <strong>4721 sayılı Türk Medeni Kanunu’nun 676. maddesi</strong> uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle rızai olarak taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.
                  </p>
                  <p>
                    <strong>2.2. Kapsam:</strong> {vm.kapsamClause}
                  </p>
                </section>

                <section className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                    MADDE 3: TAŞINMAZLARIN PAYLAŞIMI VE NAKİT İVAZ (DENKLEŞTİRME) PLANI
                  </h3>
                  <p>
                    <strong>3.1. Taşınmazların Özgülenme (Tahsis) Planı:</strong> Taraflar, aşağıda ada, parsel, yüzölçümü ve taksim değerleri yazılı taşınmazların mevcut hukuki ve fiili durumları ile hizalarında gösterilen mirasçı(lar)a özgülenmesini kabul etmişlerdir:
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px] border-collapse border border-slate-300 dark:border-slate-700">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center">Sıra</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Ada / Parsel &amp; Konum</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Nitelik</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Alan</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Taksim Değeri</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Tescil Biçimi ve İktisap Eden(ler)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {vm.parcelAllocations.map((pa, idx) => (
                          <tr key={pa.parcelId}>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center font-mono tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                              <div className="font-bold font-mono">{pa.adaParsel}</div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">{pa.konum}</div>
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                              {pa.nitelik}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                              {pa.alanStr}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums font-semibold">
                              {pa.degerStr}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                              <strong>{pa.tapuSekli}</strong>
                              <div className="text-[10px] text-slate-600 dark:text-slate-400">{pa.aliciOzet}</div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <p>
                    <strong>3.2. Nakit Denkleştirme (İvaz) Ödeme Planı:</strong> Değer farklarının giderilmesi amacıyla aşağıdaki nakit denkleştirme bedelleri, <strong>{vm.ivazOdemeVadesiStr}</strong> alacaklı mirasçıların banka IBAN hesaplarına "Miras Taksim İvaz Denkleştirme Bedeli" açıklamasıyla ödenecektir:
                  </p>

                  {vm.equalizationRows.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[11px] border-collapse border border-slate-300 dark:border-slate-700">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                            <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center">Sıra</th>
                            <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Ödeyecek Borçlu Mirasçı</th>
                            <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Tahsil Edecek Alacaklı Mirasçı</th>
                            <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Denkleştirme Tutarı</th>
                          </tr>
                        </thead>
                        <tbody>
                          {vm.equalizationRows.map((row) => (
                            <tr key={row.index}>
                              <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center font-mono tabular-nums">
                                {row.index}
                              </td>
                              <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                                {row.debtorName}
                              </td>
                              <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                                <div>{row.creditorName}</div>
                                {row.creditorIban && (
                                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                                    IBAN: {row.creditorIban}
                                  </div>
                                )}
                              </td>
                              <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums font-bold">
                                {row.amountStr}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Taşınmaz değerleri miras paylarına denk geldiğinden herhangi bir nakit denkleştirme (ivaz) ödemesi gerekmemektedir.
                    </p>
                  )}

                  {vm.cashOnlyHeirs.length > 0 && (
                    <p>
                      <strong>3.3. Taşınmaz İktisap Etmeyip Tamamen Nakit İvaz Talep Eden Mirasçılar:</strong>{' '}
                      Mirasçılardan {vm.cashOnlyHeirs.map((c) => `${c.adSoyad} (${c.hakEdilenStr})`).join(', ')}, işbu sözleşmeye konu taşınmazlar üzerinde mülkiyet hakkı edinmeyip hak edişlerinin tamamını yukarıda gösterilen nakit ivaz bedeli kapsamında tahsil edeceklerini ve bedelin ödenmesi şartıyla taşınmazlardaki miras haklarından feragat ettiklerini kabul ve beyan ederler.
                    </p>
                  )}

                  {vm.ozelNot && (
                    <p>
                      <strong>3.4. Özel Şartlar ve Tarafların Ek Mutabakatı:</strong> {vm.ozelNot}
                    </p>
                  )}
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                    MADDE 4: ELBİRLİĞİ MÜLKİYETİNİN SONA ERMESİ, TAPU TESCİLİ VE İFA YÜKÜMLÜLÜĞÜ
                  </h3>
                  <p>
                    <strong>4.1.</strong> İşbu noter onaylı sözleşmenin tüm mirasçılar tarafından imzalanması ile birlikte, yukarıda sayılan taşınmazlar üzerindeki elbirliği mülkiyeti sona ermiş sayılır. Tapu Sicil Tüzüğü’nün 20/b maddesi gereğince sözleşme, iktisap eden mirasçı(lar) adına ilgili Tapu Müdürlüklerinde doğrudan tescil talebine esas teşkil eder; gerekli görülmesi halinde tüm taraflar tapu müdürlüklerinde ferağ takriri ve muvafakat vereceklerini kabul ve taahhüt ederler.
                  </p>
                  <p>
                    <strong>4.2.</strong> Taraflar, sözleşmede kendilerine tahsis edilmeyen taşınmazlar hakkında ortaklığın giderilmesi (izale-i şüyu) davası açmayacaklarını taahhüt eder. Mirasçılardan birinin sözleşme gereğince tapu devir veya tescil yükümlülüğünü yerine getirmekten kaçınması halinde, diğer mirasçı(lar) işbu noter onaylı sözleşmeye dayanarak <strong>Tapu İptali ve Tescil Davası</strong> açma ve cebri icra yoluyla tescil talep etme hakkına sahiptir.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                    MADDE 5: ÖZGÜR İRADE, DEĞER KABULÜ, SAKLI PAY VE İBRA BEYANI
                  </h3>
                  <p>
                    Taraflar, taksime konu taşınmazların rayiç değerlerini ve yüzölçümlerini bilerek ve inceleyerek işbu paylaşım planına serbest iradeleriyle rıza gösterdiklerini; sözleşmenin kurulmasında herhangi bir hata, hile, korkutma (irade fesadı) veya aşırı yararlanma (gabin) bulunmadığını, saklı pay kurallarına ve mirasta denkleştirme esaslarına aykırılık iddiasında bulunmayacaklarını kabul ederler.{' '}
                    {vm.isTamTereke
                      ? 'Taraflar, işbu sözleşmede kararlaştırılan taşınmaz tahsisleri ve ivaz ödemelerinin eksiksiz ifa edilmesi kaydıyla muris terekesi yönünden birbirlerini gayrikabili rücu ibra ettiklerini beyan ederler.'
                      : 'Taraflar, işbu sözleşme kapsamındaki taşınmazların değerlemesi ve paylaşımı yönünden birbirlerini ibra ettiklerini; sözleşme kapsamı dışında kalan sair tereke varlıkları üzerindeki miras haklarının ise saklı olduğunu kabul ederler.'}
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                    MADDE 6: ZİLYETLİK TESLİMİ, VERGİ, TAPU HARÇLARI VE NOTER GİDERLERİ
                  </h3>
                  <p>
                    <strong>6.1. Zilyetlik ve Kullanım Teslimi:</strong> {vm.teslimClause}
                  </p>
                  <p>
                    <strong>6.2. Vergi ve Masraflar:</strong> Veraset ve İntikal Vergisi yönünden murisin terekesine ilişkin yasal yükümlülükler miras payları oranında yerine getirilir. {vm.masrafClause}
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                    MADDE 7: UYUŞMAZLIKLARIN ÇÖZÜMÜ, ARABULUCULUK VE YETKİLİ MAHKEME
                  </h3>
                  <p>
                    Taraflar işbu sözleşmeden doğabilecek her türlü ihtilafı öncelikle iyi niyet ve ailevi uzlaşı çerçevesinde çözümlemeyi kabul eder. Çözüm sağlanamaması halinde yargı yoluna başvurmadan önce zorunlu arabuluculuk sürecine başvurulacağı; yargılama gerekmesi halinde ise TMK ve HMK uyarınca görevli mahkemeler ile murisin son yerleşim yeri ({vm.sonYerlesimStr}) mahkemelerinin yetkili olduğu taraflarca bilinmektedir.
                  </p>
                </section>

                <section className="space-y-3">
                  <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                    MADDE 8: NOTER ONAYI, YÜRÜRLÜK VE İMZA BLOĞU
                  </h3>
                  <p>
                    <strong>8.1.</strong> {vm.sozlesmeSekliClause}
                  </p>
                  <p>
                    <strong>8.2.</strong> Toplam 8 (sekiz) maddeden ibaret işbu Noter Onaylı Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra {vm.duzenlemeTarihiStr} tarihinde {vm.duzenlemeYeriStr} mahallinde, {vm.noterlikStr} nezdinde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {vm.parties.map((p) => (
                      <div
                        key={p.id}
                        className="p-3 rounded-lg border border-slate-300 dark:border-slate-700 space-y-2.5 break-inside-avoid"
                      >
                        <div>
                          <div className="text-xs font-bold">
                            MİRASÇI {p.index}: {p.adSoyad}
                          </div>
                          <div className="text-[10.5px] text-slate-600 dark:text-slate-400">
                            {p.temsilOzet}
                          </div>
                          <div className="text-[10.5px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                            T.C.: {p.tcKimlik} · Pay: {p.hisseOrani}
                          </div>
                        </div>
                        <div className="pt-3 text-[11px] text-slate-500 dark:text-slate-400">
                          İmza: ..............................................
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 border border-slate-300 dark:border-slate-700 rounded-lg overflow-hidden text-[11px] break-inside-avoid">
                    <div className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100 px-3 py-1.5 font-extrabold text-center border-b border-slate-300 dark:border-slate-700">
                      NOTERLİK ONAY VE İMZA TASDİK ŞERHİ
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-300 dark:divide-slate-700">
                      <div className="p-3 space-y-1">
                        <div>
                          <strong>Düzenleyen Noterlik:</strong> {vm.noterlikStr}
                        </div>
                        <div>
                          <strong>Yevmiye No / Tarih:</strong> ..................... / {vm.duzenlemeTarihiStr}
                        </div>
                      </div>
                      <div className="p-3 min-h-[68px]">
                        <strong>Noter İmza ve Mührü:</strong>
                      </div>
                    </div>
                  </div>
                </section>
              </article>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: ŞARTA BAĞLI ÖZEL YETKİLİ NOTER VEKÂLETNAMESİ (A4 + WORD/PDF)  */}
      {/* ===================================================================== */}
      {activeTab === 'poa' && (
        <div className="space-y-4">
          <div className="no-print bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Vekâletname Veren Mirasçı (Müvekkil)
                </label>
                <select
                  value={selectedHeir?.id || ''}
                  onChange={(e) => setSelectedHeirId(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
                >
                  {heirs.length === 0 ? (
                    <option value="">Mirasçı bulunamadı</option>
                  ) : (
                    heirs.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.adSoyad} (Hisse: {h.hisseOrani})
                      </option>
                    ))
                  )}
                </select>
              </div>

              {selectedHeir && (
                <>
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Müvekkil T.C. Kimlik No
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={11}
                      value={selectedHeir.tcKimlik || ''}
                      onChange={(e) =>
                        handleUpdateHeirField(selectedHeir.id, 'tcKimlik', e.target.value)
                      }
                      placeholder="11 haneli T.C. Kimlik No"
                      className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Müvekkil Tebligat Adresi
                    </label>
                    <input
                      type="text"
                      value={selectedHeir.adres || ''}
                      onChange={(e) =>
                        handleUpdateHeirField(selectedHeir.id, 'adres', e.target.value)
                      }
                      placeholder="İlçe / İl ve açık tebligat adresi"
                      className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Tayin Edilen Vekil Adı Soyadı
                </label>
                <input
                  type="text"
                  value={config.vekilAdSoyad || ''}
                  onChange={(e) => updateConfig({ vekilAdSoyad: e.target.value })}
                  placeholder="Örn: Av. Mehmet Demir"
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Vekil T.C. Kimlik No
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={11}
                  value={config.vekilTcKimlik || ''}
                  onChange={(e) =>
                    updateConfig({
                      vekilTcKimlik: e.target.value.replace(/\D/g, '').slice(0, 11),
                    })
                  }
                  placeholder="11 haneli T.C. Kimlik No"
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Noterlik (Opsiyonel)
                </label>
                <input
                  type="text"
                  value={config.vekaletNoterlik || ''}
                  onChange={(e) => updateConfig({ vekaletNoterlik: e.target.value })}
                  placeholder="Örn: Kadıköy 4."
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Vekâletname Tarihi
                  </label>
                  <div className="flex items-center gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        const todayStr = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
                        updateConfig({ vekaletTarihi: todayStr });
                      }}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Bugün
                    </button>
                    {config.vekaletTarihi && (
                      <button
                        type="button"
                        onClick={() => updateConfig({ vekaletTarihi: '' })}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        Temizle
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="date"
                  value={toDateInputValue(config.vekaletTarihi)}
                  onChange={(e) =>
                    updateConfig({ vekaletTarihi: formatDateFromInput(e.target.value) })
                  }
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
            </div>

            {selectedHeir &&
              (!selectedHeir.tcKimlik?.trim() ||
                !selectedHeir.adres?.trim() ||
                !config.vekilAdSoyad?.trim() ||
                !config.vekilTcKimlik?.trim() ||
                !config.vekaletTarihi?.trim()) && (
                <div className="p-2.5 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] text-amber-900 dark:text-amber-200 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-bold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    Vekâletname Eksikleri:
                  </span>
                  {!selectedHeir.tcKimlik?.trim() && <span>Müvekkil T.C. No</span>}
                  {!selectedHeir.adres?.trim() && <span>Müvekkil Adresi</span>}
                  {!config.vekilAdSoyad?.trim() && <span>Vekil Adı Soyadı</span>}
                  {!config.vekilTcKimlik?.trim() && <span>Vekil T.C. No</span>}
                  {!config.vekaletTarihi?.trim() && <span>Vekâletname Tarihi</span>}
                </div>
              )}
          </div>

          {!selectedHeir || !activeScenario ? (
            <div className="p-10 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="font-bold text-slate-800 dark:text-slate-200">
                Vekâletname İçin Taksim Senaryosu ve Mirasçı Gereklidir
              </div>
              <p className="text-slate-500 max-w-md mx-auto">
                Vekâletname ekindeki taşınmaz listesinin otomatik oluşabilmesi için önce Taksim &amp; İvaz sekmesinden paylaşım hesaplayın.
              </p>
              <button
                type="button"
                onClick={onNavigateToOptimization}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition"
              >
                Taksim &amp; İvaz’a Git
              </button>
            </div>
          ) : (
            <article className="print-contract-sheet bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 max-w-4xl mx-auto space-y-5 text-[13px] leading-relaxed">
              <header className="text-center border-b border-slate-300 dark:border-slate-700 pb-4 space-y-1">
                <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
                  {poaNotaryHeading}
                </h2>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  ŞARTA VE LİSTEYE BAĞLI ÖZEL YETKİLİ VEKÂLETNAME TASLAĞI
                </p>
              </header>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse border border-slate-300 dark:border-slate-700">
                  <tbody>
                    <tr>
                      <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3 w-48">
                        MÜVEKKİL (VEREN)
                      </th>
                      <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3 font-bold">
                        {selectedHeir.adSoyad}
                      </td>
                    </tr>
                    <tr>
                      <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3">
                        T.C. KİMLİK NO
                      </th>
                      <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3 font-mono tabular-nums">
                        {selectedHeir.tcKimlik || '...........................'}
                      </td>
                    </tr>
                    <tr>
                      <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3">
                        TEBLİGAT ADRESİ
                      </th>
                      <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3">
                        {selectedHeir.adres || '............................................................................................'}
                      </td>
                    </tr>
                    <tr>
                      <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3">
                        VERASET HİSSE ORANI
                      </th>
                      <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3 font-mono font-bold">
                        {selectedHeir.hisseOrani}
                      </td>
                    </tr>
                    <tr>
                      <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3">
                        VEKİL (TAYİN EDİLEN)
                      </th>
                      <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3">
                        {effectiveVekilName} (T.C.: {config.vekilTcKimlik?.trim() || '...........................'})
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <section className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                  VEKÂLETİN KONUSU VE ÖZEL SINIRLANDIRMA HÜKMÜ
                </h3>
                <p>
                  Müvekkili olduğum muris terekesine dahil taşınmazların mirasçılar arasında rızai olarak taksimi, müstakil tapuya tescili ve ifraz işlemlerinde beni temsil etmek üzere;
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                  ÖZEL ŞART VE SINIRLILIK KAYDI (MÜTEMMİM CÜZ HÜKMÜ)
                </h3>
                <p>
                  İşbu vekâletname genel bir vekâletname OLMAYIP, münhasıran aşağıda dökümü yapılan ve işbu vekâletnamenin ayrılmaz eki ve mütemmim cüzü sayılan taşınmazlar ile sınırlıdır. Vekil;
                </p>
                <ol className="list-decimal pl-5 space-y-1.5">
                  <li>
                    Müvekkil adına yalnızca aşağıda ada, parsel ve nitelikleri açıkça yazılı taşınmazları müvekkil mülkiyetine tescil ettirmeye ve hisse devirlerini almaya yetkilidir.
                  </li>
                  <li>
                    İşbu vekâletnamede açıkça sayılmayan, ek listede yer almayan tereke dahilindeki veya müvekkilin şahsi mülkiyetindeki <strong>BAŞKA HİÇBİR TAŞINMAZI</strong> üçüncü şahıslara satmaya, devretmeye, ipotek tesis etmeye, ferağ vermeye, bağışlamaya veya tasarrufta bulunmaya KESİNLİKLE YETKİLİ DEĞİLDİR.
                  </li>
                  <li>
                    Taşınmazların taksimi sonucu doğacak nakit ivaz (denkleştirme bedeli) ödemelerini müvekkil adına açılmış banka hesabına yatırtmaya yetkili olup, kendi şahsına tahsilat yapamaz.
                  </li>
                </ol>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                  MÜTEMMİM CÜZ EK LİSTE (YETKİ VERİLEN TAŞINMAZLAR)
                </h3>

                {poaAssignedParcels.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse border border-slate-300 dark:border-slate-700">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center">No</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Ada / Parsel</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Konum / Mevkii</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Nitelik</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Alan</th>
                          <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Taksim Değeri</th>
                        </tr>
                      </thead>
                      <tbody>
                        {poaAssignedParcels.map((p, idx) => (
                          <tr key={p.id}>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center font-mono tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 font-mono font-bold">
                              Ada {p.ada} / Parsel {p.parselNo}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                              {[p.il, p.ilce, p.mahalle].filter(Boolean).join(' / ') || '-'}
                              {p.mevkii ? ` · ${p.mevkii}` : ''}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                              {p.nitelik || '-'}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                              {formatArea(p.alanM2)}
                            </td>
                            <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums font-bold">
                              {formatCurrency(p.toplamDegerTL)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-xs">
                    Bu malike taşınmaz tahsis edilmemiştir. Müvekkil tereke taşınmazlarından mülkiyet edinmeyecek olup, vekil müvekkil adına doğan nakit ivaz denkleştirme bedellerini müvekkil hesabına tahsil etmeye ve tescil/ferağ feragatlerini imzalamaya yetkilidir.
                  </p>
                )}

                <p>
                  Yukarıda kayıtlı şart ve sınırlamalar dairesinde, ilgili Tapu Müdürlükleri, Kadastro Müdürlükleri ve Noterlikler nezdinde taksim sözleşmelerini imzalamaya, hak ediş ve ivaz bedellerini tesellüme mezun ve yetkili kılınmıştır.
                </p>
              </section>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row justify-between gap-4 text-xs">
                <div>
                  <strong>TARİH:</strong> {config.vekaletTarihi?.trim() || '...... / ...... / 202...'}
                </div>
                <div className="p-3.5 rounded-lg border border-slate-300 dark:border-slate-700 min-w-[260px] space-y-3">
                  <div>
                    <div className="font-bold">MÜVEKKİL: {selectedHeir.adSoyad}</div>
                    {selectedHeir.sadeceNakitIstiyor && (
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                        (SADECE NAKİT İVAZ ALACAKLISI)
                      </div>
                    )}
                  </div>
                  <div className="pt-3 text-slate-500">İmza: ..........................................</div>
                </div>
              </div>
            </article>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: FİİLİ KULLANIM VE RIZAI TAKSİM SÖZLEŞMESİ (ALT KML VARSA)      */}
      {/* ===================================================================== */}
      {activeTab === 'fiili_taksim' && targetSubParcel && (
        <div className="space-y-4">
          <div className="no-print bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Sözleşme Tanzim Edilecek Parsel
                </label>
                <select
                  value={targetSubParcel.id}
                  onChange={(e) => setSelectedParcelId(e.target.value)}
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {parcelsWithSubAreas.map((p) => (
                    <option key={p.id} value={p.id}>
                      Ada {p.ada} / Parsel {p.parselNo} - {p.mevkii || 'Mevkii'} ({p.subUsageAreas?.length || 0} Alt Kullanım Bölümü)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">
                    Düzenlenme Tarihi
                  </label>
                  <div className="flex items-center gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        const now = new Date();
                        const todayStr = `${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
                        updateConfig({ fiiliTaksimTarihi: todayStr });
                      }}
                      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Bugün
                    </button>
                    {config.fiiliTaksimTarihi && (
                      <button
                        type="button"
                        onClick={() => updateConfig({ fiiliTaksimTarihi: '' })}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        Temizle
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="date"
                  value={toDateInputValue(config.fiiliTaksimTarihi)}
                  onChange={(e) =>
                    updateConfig({ fiiliTaksimTarihi: formatDateFromInput(e.target.value) })
                  }
                  className="w-full p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
            </div>

            {(() => {
              const assignedIds = new Set(
                (targetSubParcel.subUsageAreas || [])
                  .map((s) => s.assignedHeirId)
                  .filter(Boolean)
              );
              const missingTcHeirs = heirs.filter(
                (h) => assignedIds.has(h.id) && !h.tcKimlik?.trim()
              );
              if (missingTcHeirs.length === 0) return null;
              return (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                    Sözleşme tarafı hissedarların eksik T.C. Kimlik bilgileri:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {missingTcHeirs.map((h) => (
                      <div key={h.id} className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
                          {h.adSoyad}:
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={11}
                          value={h.tcKimlik || ''}
                          onChange={(e) =>
                            handleUpdateHeirField(h.id, 'tcKimlik', e.target.value)
                          }
                          placeholder="T.C. Kimlik No"
                          className="flex-1 p-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          <article className="print-contract-sheet bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 max-w-4xl mx-auto space-y-5 text-[13px] leading-relaxed">
            <header className="text-center border-b border-slate-300 dark:border-slate-700 pb-4 space-y-1">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
                TAŞINMAZ FİİLİ KULLANIM VE RIZAI TAKSİM SÖZLEŞMESİ
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                KULLANIM SINIRLARI KROKİSİ VE KOORDİNAT CETVELİ EKİ İLE BİRLİKTE
              </p>
            </header>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse border border-slate-300 dark:border-slate-700">
                <tbody>
                  <tr>
                    <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3 w-48">
                      İL / İLÇE / MAHALLE
                    </th>
                    <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3">
                      {targetSubParcel.il || '-'} / {targetSubParcel.ilce || '-'} / {targetSubParcel.mahalle || '-'}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3">
                      ADA / PARSEL / PAFTA
                    </th>
                    <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3 font-mono font-bold">
                      Ada {targetSubParcel.ada} / Parsel {targetSubParcel.parselNo} / Pafta {targetSubParcel.pafta || '-'}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3">
                      MEVKİİ / NİTELİK
                    </th>
                    <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3">
                      {targetSubParcel.mevkii || '-'} · {targetSubParcel.nitelik}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3">
                      TOPLAM YÜZÖLÇÜMÜ
                    </th>
                    <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3 font-mono tabular-nums font-bold">
                      {formatArea(targetSubParcel.alanM2)}
                    </td>
                  </tr>
                  <tr>
                    <th className="border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 print:bg-slate-100 py-1.5 px-3">
                      DÜZENLENME TARİHİ
                    </th>
                    <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-3 font-mono tabular-nums">
                      {config.fiiliTaksimTarihi?.trim() || '...... / ...... / 20....'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                1. SÖZLEŞMENİN AMACI
              </h3>
              <p>
                Yukarıda tapu kaydı yazılı taşınmaz üzerinde müşterek veya iştirak halinde malik bulunan aşağıda imzası olan hissedarlar, taşınmazın müstakil ifrazı tapu kütüğünde tescil edilinceye kadar, taşınmaz üzerindeki fiili kullanım, tasarruf, ekim, dikim ve yararlanma sınırlarını tam bir rıza ile belirlemek üzere işbu sözleşmeyi tanzim etmişlerdir.
              </p>
            </section>

            <section className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                2. FİİLİ KULLANIM VE TAHSİS CETVELİ
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse border border-slate-300 dark:border-slate-700">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center">No</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Kullanım Bölümü</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Alan</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Tahsis Edilen Malik</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Koordinat Özeti</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(targetSubParcel.subUsageAreas || []).map((sub, idx) => {
                      const assignedHeir = heirs.find((h) => h.id === sub.assignedHeirId);
                      const heirName = assignedHeir?.adSoyad || sub.assignedHeirName || 'Tahsis Yapılmadı';
                      const coordSummary = sub.coordinates
                        .slice(0, 3)
                        .map(([lat, lng]) => `(${lat.toFixed(5)}, ${lng.toFixed(5)})`)
                        .join(' ');
                      return (
                        <tr key={sub.id}>
                          <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center font-mono tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 font-semibold">
                            {sub.name}
                          </td>
                          <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono tabular-nums">
                            {formatArea(sub.alanM2)}
                          </td>
                          <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                            <div className="font-semibold">{heirName}</div>
                            {assignedHeir?.tcKimlik && (
                              <div className="text-[10px] font-mono text-slate-500">
                                T.C.: {assignedHeir.tcKimlik}
                              </div>
                            )}
                          </td>
                          <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 font-mono text-[10px] text-slate-600 dark:text-slate-400">
                            {coordSummary || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                3. MÜDAHALENİN MEN&apos;İ VE KARŞILIKLI TAAHHÜT
              </h3>
              <p>
                Hissedarlardan hiçbiri, diğer bir hissedara işbu sözleşmeyle tahsis edilmiş bulunan kullanım bölümüne haksız müdahalede bulunamaz, diğer hissedarın tasarrufunu engelleyemez. Her hissedar kendisine tahsis edilen alandan doğan gelir, ürün ve semerelerden tek başına tasarruf etme hakkına sahiptir.
              </p>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                4. NOTER ONAYI VE İMZALAR
              </h3>
              <p>
                İşbu sözleşme ve ekindeki koordinatlı kullanım krokisi, hissedarlarca notere tasdik ettirilerek bağlayıcı kılınacak; ileride yapılacak her türlü tapu, kamulaştırma ve ifraz işleminde esas kabul edilecektir.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {heirs
                  .filter((h) =>
                    (targetSubParcel.subUsageAreas || []).some((s) => s.assignedHeirId === h.id)
                  )
                  .map((h) => (
                    <div
                      key={h.id}
                      className="p-3 rounded-lg border border-slate-300 dark:border-slate-700 space-y-3 break-inside-avoid"
                    >
                      <div>
                        <div className="text-xs font-bold">{h.adSoyad}</div>
                        <div className="text-[10.5px] font-mono text-slate-600 dark:text-slate-400">
                          T.C.: {h.tcKimlik || '....................'}
                        </div>
                      </div>
                      <div className="pt-3 text-[11px] text-slate-500">
                        İmza: ..............................................
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          </article>
        </div>
      )}
    </div>
  );
};
