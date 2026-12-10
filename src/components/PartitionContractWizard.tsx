import React, { useMemo, useState } from 'react';
import { Heir, PartitionContractConfig, ProjectState } from '../types';
import {
  buildContractData,
  createDefaultContractConfig,
  generateTmk676ContractText,
  generateTmk676ContractWordDoc,
} from '../utils/partitionContractGenerator';
import { saveAs } from 'file-saver';
import {
  ScrollText,
  User,
  Users,
  Scale,
  FileCheck,
  Printer,
  Download,
  Copy,
  Check,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  FileText,
  CheckCircle2,
} from 'lucide-react';

interface PartitionContractWizardProps {
  project: ProjectState;
  onUpdateContractConfig: (config: PartitionContractConfig) => void;
  onUpdateHeirs: (heirs: Heir[]) => void;
  onNavigateToOptimization: () => void;
  onNavigateToHeirs: () => void;
}

type WizardStep = 1 | 2 | 3 | 4;

const STEPS: Array<{ id: WizardStep; num: string; title: string; subtitle: string }> = [
  { id: 1, num: '01', title: 'Muris & Veraset', subtitle: 'Mirasbırakan ve veraset ilamı' },
  { id: 2, num: '02', title: 'Taraflar', subtitle: 'T.C. ve tebligat adresleri' },
  { id: 3, num: '03', title: 'Paylaşım & Şartlar', subtitle: 'Parseller, ivaz ve harçlar' },
  { id: 4, num: '04', title: 'Önizleme & İndirme', subtitle: 'PDF, Word (.doc) ve .TXT' },
];

export const PartitionContractWizard: React.FC<PartitionContractWizardProps> = ({
  project,
  onUpdateContractConfig,
  onUpdateHeirs,
  onNavigateToOptimization,
  onNavigateToHeirs,
}) => {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [copied, setCopied] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const config = useMemo(() => createDefaultContractConfig(project), [project]);
  const vm = useMemo(() => buildContractData(project, config), [project, config]);

  const missingTcCount = project.heirs.filter((h) => !h.tcKimlik?.trim()).length;
  const missingAddressCount = project.heirs.filter((h) => !h.adres?.trim()).length;

  const updateConfig = (patch: Partial<PartitionContractConfig>) => {
    onUpdateContractConfig({
      ...config,
      ...patch,
    });
  };

  const handleUpdateHeirField = (
    heirId: string,
    field: 'tcKimlik' | 'adres',
    value: string
  ) => {
    const nextHeirs = project.heirs.map((h) =>
      h.id === heirId ? { ...h, [field]: value } : h
    );
    onUpdateHeirs(nextHeirs);
  };

  const handleSyncMurisFromRoot = () => {
    updateConfig({
      murisAdSoyad: project.rootOwnerName || '',
    });
  };

  const handleCopyText = async () => {
    setActionNotice(null);
    try {
      const text = generateTmk676ContractText(project, config);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionNotice('Sözleşme metni panoya kopyalanamadı. Tarayıcı iznini kontrol edin.');
    }
  };

  const handleDownloadTxt = () => {
    const text = generateTmk676ContractText(project, config);
    const safeName = (project.projectName || 'Miras_Taksim')
      .replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ_ -]/g, '_');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    saveAs(blob, `${safeName}_Miras_Taksim_Sozlesmesi.txt`);
  };

  const handleDownloadWord = () => {
    const htmlDoc = generateTmk676ContractWordDoc(project, config);
    const safeName = (project.projectName || 'Miras_Taksim')
      .replace(/[^a-zA-Z0-9ığüşöçİĞÜŞÖÇ_ -]/g, '_');
    const blob = new Blob([htmlDoc], { type: 'application/msword;charset=utf-8' });
    saveAs(blob, `${safeName}_Miras_Taksim_Sozlesmesi.doc`);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <div className="p-6 space-y-6">
      {/* Top Header - Hidden in Print */}
      <div className="no-print flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ScrollText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            Miras Taksim Sözleşmesi Hazırlama Sihirbazı
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            4721 sayılı TMK md. 676 uyarınca elbirliği mülkiyetini sona erdiren yazılı paylaşma sözleşmesini mevcut parsel ve ivaz verileriyle oluşturun.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
          <span>{project.parcels.length} Taşınmaz</span>
          <span aria-hidden="true">·</span>
          <span>{project.heirs.length} Mirasçı</span>
          <span aria-hidden="true">·</span>
          <span>{vm.hasActiveScenario ? 'Taksim Hazır' : 'Taksim Bekliyor'}</span>
        </div>
      </div>

      {/* Stepper Bar - Hidden in Print */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((step) => {
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;

          return (
            <button
              key={step.id}
              type="button"
              onClick={() => setCurrentStep(step.id)}
              className={`p-3.5 rounded-xl border text-left transition-colors flex items-start gap-3 ${
                isActive
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <span
                className={`font-mono tabular-nums text-xs font-bold px-2 py-1 rounded-md shrink-0 ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : isCompleted
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {step.num}
              </span>
              <div className="min-w-0">
                <div
                  className={`text-xs font-bold truncate ${
                    isActive
                      ? 'text-blue-950 dark:text-blue-200'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {step.title}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {step.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Notice if Scenario Not Computed Yet */}
      {!vm.hasActiveScenario && currentStep !== 4 && (
        <div className="no-print p-4 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Henüz Taksim Dağıtım Senaryosu Hesaplanmadı</div>
              <p className="text-[11px] opacity-90 mt-0.5">
                Kimlik ve veraset bilgilerini şimdiden doldurabilirsiniz; ancak sözleşmedeki parsel paylaşım ve nakit ivaz cetvelinin dolması için Taksim &amp; AI sekmesinde dağıtım hesaplanmalıdır.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigateToOptimization}
            className="shrink-0 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition whitespace-nowrap"
          >
            Taksim Hesabına Git
          </button>
        </div>
      )}

      {/* STEP 1: MURIS & VERASET */}
      {currentStep === 1 && (
        <div className="no-print bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                01. Mirasbırakan (Muris) ve Veraset İlamı Künyesi
              </h2>
            </div>
            {project.rootOwnerName && (
              <button
                type="button"
                onClick={handleSyncMurisFromRoot}
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                1. Kuşak Mülk Sahibinden Aktar ({project.rootOwnerName})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                Mirasbırakan (Muris) Adı Soyadı
              </label>
              <input
                type="text"
                value={config.murisAdSoyad}
                onChange={(e) => updateConfig({ murisAdSoyad: e.target.value })}
                placeholder="Örn: Ahmet Yılmaz"
                className="w-full mt-1 p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-semibold"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                Anne ve Baba Adı (İsteğe Bağlı)
              </label>
              <input
                type="text"
                value={config.murisAnneBabaAdi || ''}
                onChange={(e) => updateConfig({ murisAnneBabaAdi: e.target.value })}
                placeholder="Örn: Mehmet - Fatma"
                className="w-full mt-1 p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                Doğum Tarihi (İsteğe Bağlı)
              </label>
              <input
                type="text"
                value={config.murisDogumTarihi || ''}
                onChange={(e) => updateConfig({ murisDogumTarihi: e.target.value })}
                placeholder="Örn: 12.04.1942"
                className="w-full mt-1 p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                Vefat Tarihi (TMK md. 676 için önemli)
              </label>
              <input
                type="text"
                value={config.vefatTarihi || ''}
                onChange={(e) => updateConfig({ vefatTarihi: e.target.value })}
                placeholder="Örn: 18.09.2023"
                className="w-full mt-1 p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                Murisin Son Yerleşim Yeri (Yetkili Sulh Hukuk Mahkemesi Belirlemesi İçin)
              </label>
              <input
                type="text"
                value={config.sonYerlesimYeri || ''}
                onChange={(e) => updateConfig({ sonYerlesimYeri: e.target.value })}
                placeholder="Örn: Merkez / Balıkesir"
                className="w-full mt-1 p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-3">
              Mirasçılık Belgesi (Veraset İlamı) Bilgileri
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Belgeyi Düzenleyen Mahkeme / Noterlik
                </label>
                <input
                  type="text"
                  value={config.verasetMakami || ''}
                  onChange={(e) => updateConfig({ verasetMakami: e.target.value })}
                  placeholder="Örn: Bursa 2. Sulh Hukuk Mahkemesi / 4. Noterliği"
                  className="w-full mt-1 p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Esas / Karar / Yevmiye Numarası
                </label>
                <input
                  type="text"
                  value={config.verasetBelgeNo || ''}
                  onChange={(e) => updateConfig({ verasetBelgeNo: e.target.value })}
                  placeholder="Örn: 2024/145 E. - 2024/210 K. veya Yevmiye 11402"
                  className="w-full mt-1 p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Veraset İlamı Tarihi
                </label>
                <input
                  type="text"
                  value={config.verasetTarihi || ''}
                  onChange={(e) => updateConfig({ verasetTarihi: e.target.value })}
                  placeholder="Örn: 05.11.2024"
                  className="w-full mt-1 p-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button
              type="button"
              onClick={() => setCurrentStep(2)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              Sonraki Adım: Taraflar (Mirasçılar)
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: TARAFLAR (INLINE TC & ADDRESS EDIT) */}
      {currentStep === 2 && (
        <div className="no-print bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                02. Taraf Mirasçılar, T.C. Kimlik ve Tebligat Adresleri
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                TMK md. 676 uyarınca sözleşmenin geçerliliği için bütün yasal ve atanmış mirasçıların sözleşmede yer alması ve imzalaması zorunludur.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateToHeirs}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition whitespace-nowrap"
            >
              Mirasçı Listesini Düzenle
            </button>
          </div>

          {project.heirs.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-3">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Projede henüz mirasçı kaydı bulunmuyor.
              </div>
              <button
                type="button"
                onClick={onNavigateToHeirs}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
              >
                Veraset &amp; Malikler Sekmesine Git
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Sıra</th>
                    <th className="py-2.5 px-3">Mirasçı Adı Soyadı</th>
                    <th className="py-2.5 px-3 text-center font-mono">Miras Payı</th>
                    <th className="py-2.5 px-3">T.C. Kimlik No</th>
                    <th className="py-2.5 px-3">Tebligat / İkametgah Adresi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {project.heirs.map((heir, idx) => (
                    <tr key={heir.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {heir.adSoyad}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {heir.kusak}. Kuşak
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400">
                        {heir.hisseOrani}
                      </td>
                      <td className="py-2.5 px-3 min-w-[150px]">
                        <input
                          type="text"
                          maxLength={11}
                          value={heir.tcKimlik || ''}
                          onChange={(e) =>
                            handleUpdateHeirField(heir.id, 'tcKimlik', e.target.value)
                          }
                          placeholder="11 haneli T.C. No"
                          className="w-full p-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-slate-100"
                        />
                      </td>
                      <td className="py-2.5 px-3 min-w-[260px]">
                        <input
                          type="text"
                          value={heir.adres || ''}
                          onChange={(e) =>
                            handleUpdateHeirField(heir.id, 'adres', e.target.value)
                          }
                          placeholder="Mahalle, Cadde/Sokak, No, İlçe / İl"
                          className="w-full p-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Completeness Status & TMK 676 Confirmation */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
            {(missingTcCount > 0 || missingAddressCount > 0) && (
              <div className="text-[11px] text-amber-700 dark:text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {missingTcCount > 0 ? `${missingTcCount} mirasçının T.C. Kimlik No` : ''}
                  {missingTcCount > 0 && missingAddressCount > 0 ? ' ve ' : ''}
                  {missingAddressCount > 0 ? `${missingAddressCount} mirasçının adresi` : ''} boş bırakılmış (boş alanlar sözleşmede imza öncesi doldurulabilir noktalı alan olarak basılır).
                </span>
              </div>
            )}

            <label className="flex items-start gap-2.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={config.tumMirascilarOnayi}
                onChange={(e) => updateConfig({ tumMirascilarOnayi: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <div>
                <span className="font-bold text-slate-900 dark:text-slate-100 block">
                  TMK md. 676 Tüm Mirasçıların Katılım Teyidi
                </span>
                <span className="text-[11px] text-slate-600 dark:text-slate-400">
                  Veraset ilamında yer alan tüm yasal ve atanmış mirasçıların yukarıda eksiksiz listelendiğini, sözleşme dışında kalan başka mirasçı bulunmadığını onaylıyorum.
                </span>
              </div>
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Önceki Adım
            </button>
            <button
              type="button"
              onClick={() => setCurrentStep(3)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              Sonraki Adım: Paylaşım &amp; Şartlar
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: PARSEL PAYLAŞIMI, İVAZ & TMK 676 ŞARTLARI */}
      {currentStep === 3 && (
        <div className="no-print bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Scale className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                03. Taşınmaz Paylaşım Özeti, İvaz ve Sözleşme Hükümleri
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Mevcut parseller ve ivaz denkleştirme tutarları aktif taksim senaryosundan otomatik okunur.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateToOptimization}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition whitespace-nowrap"
            >
              Paylaşımı Düzenle (Taksim &amp; AI)
            </button>
          </div>

          {/* Parcel Allocation Summary Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Sözleşmeye Konu Taşınmazlar ({vm.parcelAllocations.length} Adet)
              </span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                Toplam Değer: <strong className="text-slate-900 dark:text-slate-100">{vm.totalPortfolioStr}</strong>
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 px-3">Ada / Parsel</th>
                    <th className="py-2 px-3">Konum</th>
                    <th className="py-2 px-3 text-right font-mono">Alan</th>
                    <th className="py-2 px-3 text-right font-mono">Taksim Değeri</th>
                    <th className="py-2 px-3">Tescil Biçimi ve Malik</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {vm.parcelAllocations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500">
                        Projede taşınmaz kaydı bulunmuyor.
                      </td>
                    </tr>
                  ) : (
                    vm.parcelAllocations.map((pa) => (
                      <tr key={pa.parcelId}>
                        <td className="py-2 px-3 font-mono font-bold text-slate-900 dark:text-slate-100">
                          {pa.adaParsel}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-400">
                          {pa.konum} · {pa.nitelik}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {pa.alanStr}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                          {pa.degerStr}
                        </td>
                        <td className="py-2 px-3">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {pa.tapuSekli}:
                          </span>{' '}
                          <span className="text-slate-600 dark:text-slate-400">{pa.aliciOzet}</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Equalization / Ivaz Summary */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200">
                Nakit Denkleştirme (İvaz) Kalemleri ({vm.equalizationRows.length})
              </span>
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                Toplam İvaz: <strong className="text-blue-700 dark:text-blue-400">{vm.totalIvazStr}</strong>
              </span>
            </div>

            {vm.equalizationRows.length === 0 ? (
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs text-slate-600 dark:text-slate-400">
                {vm.hasActiveScenario
                  ? 'Nakit denkleştirme (ivaz) gerektiren değer farkı bulunmamaktadır.'
                  : 'Taksim senaryosu hesaplandığında ivaz tutarları otomatik listelenecektir.'}
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2 px-3">Ödeyecek Borçlu</th>
                      <th className="py-2 px-3">Tahsil Edecek Alacaklı</th>
                      <th className="py-2 px-3 text-right font-mono">Tutar (TL)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {vm.equalizationRows.map((row) => (
                      <tr key={row.index}>
                        <td className="py-2 px-3 font-semibold text-red-700 dark:text-red-400">
                          {row.debtorName}
                        </td>
                        <td className="py-2 px-3 font-semibold text-emerald-700 dark:text-emerald-400">
                          {row.creditorName}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                          {row.amountStr}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Contract Terms Settings */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1.5">
                Tapu Harç, Vergi ve Noter Masrafları (Madde 5)
              </label>
              <div className="space-y-2">
                {[
                  {
                    value: 'hisse_orani' as const,
                    label: 'Miras Payları Oranında',
                    desc: 'Tüm harç ve masraflar veraset payı oranında paylaşılır.',
                  },
                  {
                    value: 'esit' as const,
                    label: 'Tüm Mirasçılar Arasında Eşit',
                    desc: 'Miras payından bağımsız olarak kişi başı eşit ödenir.',
                  },
                  {
                    value: 'alan_odeyecek' as const,
                    label: 'Taşınmazı İktisap Eden Öder',
                    desc: 'Her parselin devir masrafını o parseli alan malik öder.',
                  },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateConfig({ masrafPaylasimSekli: opt.value })}
                    className={`w-full p-2.5 rounded-lg border text-left transition ${
                      config.masrafPaylasimSekli === opt.value
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {opt.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {opt.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block mb-1.5">
                  Sözleşme Düzenleme Şekli (Madde 7)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateConfig({ sozlesmeSekli: 'adi_yazili' })}
                    className={`p-2.5 rounded-lg border text-left transition ${
                      config.sozlesmeSekli === 'adi_yazili'
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Adi Yazılı (TMK 676)
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Tüm mirasçıların imzası yeterlidir
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateConfig({ sozlesmeSekli: 'noter_onayli' })}
                    className={`p-2.5 rounded-lg border text-left transition ${
                      config.sozlesmeSekli === 'noter_onayli'
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Noter Onaylı Şekil
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Tapu için noter imza tasdiki
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                    Düzenleme Yeri (İl / İlçe)
                  </label>
                  <input
                    type="text"
                    value={config.duzenlemeYeri || ''}
                    onChange={(e) => updateConfig({ duzenlemeYeri: e.target.value })}
                    placeholder="Örn: Kadıköy / İstanbul"
                    className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                    Düzenleme Tarihi
                  </label>
                  <input
                    type="text"
                    value={config.duzenlemeTarihi || ''}
                    onChange={(e) => updateConfig({ duzenlemeTarihi: e.target.value })}
                    placeholder="GG.AA.YYYY"
                    className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
                  Ek Özel Şart / Teslim Notu (İsteğe Bağlı)
                </label>
                <textarea
                  rows={2}
                  value={config.ozelNot || ''}
                  onChange={(e) => updateConfig({ ozelNot: e.target.value })}
                  placeholder="Örn: Mevcut tarım mahsulü hasat sonuna kadar mevcut zilyedinde kalacaktır..."
                  className="w-full mt-1 p-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep(2)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Önceki Adım
            </button>
            <button
              type="button"
              onClick={() => setCurrentStep(4)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
            >
              Sözleşmeyi Oluştur ve Önizle
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: LIVE A4 PREVIEW & EXPORT */}
      {currentStep === 4 && (
        <div className="space-y-5">
          {/* Action Toolbar - Hidden in Print */}
          <div className="no-print bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Şartları Düzenle
              </button>
              <div className="text-xs">
                <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  TMK md. 676 Sözleşme Belgesi Hazır
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {vm.sozlesmeSekliLabel} · {vm.parties.length} Taraf · {vm.parcelAllocations.length} Taşınmaz
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                .TXT İndir
              </button>

              <button
                type="button"
                onClick={handleDownloadWord}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition"
              >
                <FileText className="w-3.5 h-3.5" />
                Word (.doc) İndir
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

          {actionNotice && (
            <div className="no-print p-3 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200">
              {actionNotice}
            </div>
          )}

          {/* Legal Readiness Checklist - Hidden in Print */}
          {(!config.tumMirascilarOnayi || missingTcCount > 0 || missingAddressCount > 0 || !vm.hasActiveScenario) && (
            <div className="no-print p-3.5 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                İmza Öncesi Kontrol Listesi
              </div>
              <ul className="list-disc pl-5 text-[11px] space-y-0.5">
                {!vm.hasActiveScenario && (
                  <li>Taksim paylaşım senaryosu henüz hesaplanmamış; taşınmazlar tahsis edilmedi olarak görünüyor.</li>
                )}
                {!config.tumMirascilarOnayi && (
                  <li>Adım 2’de “Tüm mirasçılar eksiksiz listelenmiştir” teyidi henüz işaretlenmedi.</li>
                )}
                {missingTcCount > 0 && (
                  <li>{missingTcCount} mirasçının T.C. Kimlik Numarası boş (noktalı imza alanı bırakıldı).</li>
                )}
                {missingAddressCount > 0 && (
                  <li>{missingAddressCount} mirasçının tebligat adresi boş.</li>
                )}
              </ul>
            </div>
          )}

          {/* A4 Printable Legal Document Sheet */}
          <article className="print-contract-sheet bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 sm:p-12 max-w-4xl mx-auto space-y-6 text-[13px] leading-relaxed">
            <header className="text-center border-b border-slate-300 dark:border-slate-700 pb-4 space-y-1">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                {vm.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {vm.subtitle}
              </p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs border border-slate-200 dark:border-slate-800 rounded-lg p-3 bg-slate-50/60 dark:bg-slate-800/40 print:bg-white">
              <div>
                <span className="text-slate-500 block text-[10px]">Düzenleme Şekli</span>
                <strong className="text-slate-900 dark:text-slate-100">{vm.sozlesmeSekliLabel}</strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Düzenleme Yeri ve Tarihi</span>
                <strong className="text-slate-900 dark:text-slate-100">
                  {vm.duzenlemeYeriStr} — {vm.duzenlemeTarihiStr}
                </strong>
              </div>
              <div>
                <span className="text-slate-500 block text-[10px]">Tereke Değeri / Toplam İvaz</span>
                <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {vm.totalPortfolioStr} / {vm.totalIvazStr}
                </strong>
              </div>
            </div>

            <section className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                MADDE 1: TARAFLAR VE MİRASBIRAKAN (MURİS)
              </h3>
              <p>
                <strong>1.1. Mirasbırakan (Muris):</strong> {vm.vefatTarihiStr} tarihinde vefat eden, son yerleşim yeri {vm.sonYerlesimStr} olan muris <strong>{vm.murisAdSoyad}</strong>
                {vm.murisKimlikDetay ? ` (${vm.murisKimlikDetay})` : ''} hakkında tanzim edilen {vm.verasetBilgisiStr} gereğince yasal/atanmış mirasçı sıfatını haiz tüm mirasçılar aşağıda kimlik ve tebligat bilgileriyle taraf olarak yer almaktadır:
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse border border-slate-300 dark:border-slate-700">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center">No</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Adı Soyadı</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 font-mono">T.C. Kimlik No</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Tebligat Adresi</th>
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
                        <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 font-semibold">
                          {p.adSoyad}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 font-mono tabular-nums">
                          {p.tcKimlik}
                        </td>
                        <td className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">
                          {p.adres}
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
                MADDE 2: SÖZLEŞMENİN KONUSU VE HUKUKİ DAYANAĞI
              </h3>
              <p>
                İşbu sözleşmenin konusu; muris {vm.murisAdSoyad}’dan tüm mirasçılara elbirliği halinde intikal eden ve dökümü Madde 3’te yer alan taşınmaz malların, <strong>4721 sayılı Türk Medeni Kanunu’nun 676. maddesi</strong> uyarınca bütün mirasçıların ortak iradesi ve anlaşması suretiyle taksim edilmesi, elbirliği mülkiyetinin sona erdirilmesi ve tapu siciline müstakil veya kararlaştırılan paylı mülkiyet esaslarına göre tescilinin sağlanmasıdır.
              </p>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                MADDE 3: TAŞINMAZ MALLARIN PAYLAŞIM VE NAKİT İVAZ (DENKLEŞTİRME) ESASLARI
              </h3>
              <p>
                <strong>3.1. Taşınmazların Paylaşım Planı:</strong>
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse border border-slate-300 dark:border-slate-700">
                  <thead>
                    <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center">Sıra</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Ada / Parsel &amp; Konum</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Nitelik</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Alan</th>
                      <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Değer</th>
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
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{pa.konum}</div>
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
                          <div className="text-[11px] text-slate-600 dark:text-slate-400">{pa.aliciOzet}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p>
                <strong>3.2. Nakit Denkleştirme (İvaz) Ödeme Planı:</strong> Taşınmaz değerleri arasındaki farkların giderilmesi amacıyla aşağıdaki nakit denkleştirme bedelleri, tapu devir ve tescil işlemlerinden en geç 3 (üç) iş günü önce alacaklı mirasçıların banka IBAN hesaplarına "Miras Taksim İvaz Denkleştirme Bedeli" açıklamasıyla ödenecektir:
              </p>

              {vm.equalizationRows.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse border border-slate-300 dark:border-slate-700">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800 print:bg-slate-100">
                        <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-center">Sıra</th>
                        <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Ödeyecek Borçlu Mirasçı</th>
                        <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2">Tahsil Edecek Alacaklı Mirasçı</th>
                        <th className="border border-slate-300 dark:border-slate-700 py-1.5 px-2 text-right font-mono">Tutar</th>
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
                            {row.creditorName}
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
                <p className="text-xs text-slate-600 dark:text-slate-400">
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

            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                MADDE 4: ELBİRLİĞİ MÜLKİYETİNİN SONA ERMESİ VE TAPU TESCİL TAAHHÜDÜ
              </h3>
              <p>
                İşbu sözleşmenin bütün mirasçılar tarafından imzalanması ile birlikte, yukarıda sayılan taşınmazlar üzerindeki elbirliği mülkiyeti sona ermiş sayılır. Taraflar, sözleşmede kendilerine tahsis edilmeyen diğer taşınmazlar yönünden tapu müdürlüklerinde ferağ takriri ve muvafakat vereceklerini, tescil işlemlerinin önünü açacaklarını ve işbu sözleşmeye konu taşınmazlar hakkında ortaklığın giderilmesi (izale-i şüyu) davası açmayacaklarını gayrikabili rücu kabul ve taahhüt ederler.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                MADDE 5: TAPU HARÇLARI, VERGİ VE MASRAFLAR
              </h3>
              <p>{vm.masrafClause}</p>
            </section>

            <section className="space-y-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                MADDE 6: UYUŞMAZLIKLARIN ÇÖZÜMÜ, ARABULUCULUK VE YETKİLİ MAHKEME
              </h3>
              <p>
                Taraflar işbu sözleşmeden doğabilecek her türlü ihtilafı öncelikle iyi niyet ve ailevi uzlaşı çerçevesinde çözümlemeyi kabul eder. Çözüm sağlanamaması halinde yargı yoluna başvurmadan önce zorunlu arabuluculuk sürecine başvurulacağı; yargılama gerekmesi halinde ise TMK ve HMK uyarınca görevli Sulh Hukuk Mahkemesi ile murisin son yerleşim yeri ({vm.sonYerlesimStr}) mahkemelerinin yetkili olduğu taraflarca bilinmektedir.
              </p>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wide border-b border-slate-200 dark:border-slate-700 pb-1">
                MADDE 7: SÖZLEŞME ŞEKLİ, YÜRÜRLÜK VE İMZALAR
              </h3>
              <p>{vm.sozlesmeSekliClause}</p>
              <p>
                Toplam 7 (yedi) maddeden ibaret işbu Miras Taksim Sözleşmesi, tüm mirasçılar tarafından okunup anlaşıldıktan sonra {vm.duzenlemeTarihiStr} tarihinde {vm.duzenlemeYeriStr}’nde serbest iradeyle imza altına alınarak yürürlüğe girmiştir.
              </p>

              {/* Signature Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                {vm.parties.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-lg border border-slate-300 dark:border-slate-700 space-y-3 break-inside-avoid"
                  >
                    <div>
                      <div className="text-xs font-bold">
                        MİRASÇI {p.index}: {p.adSoyad}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        T.C.: {p.tcKimlik} · Pay: {p.hisseOrani}
                      </div>
                    </div>
                    <div className="pt-4 text-[11px] text-slate-500 dark:text-slate-400">
                      İmza: ....................................................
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
