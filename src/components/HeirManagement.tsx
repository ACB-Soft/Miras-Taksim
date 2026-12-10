import React, { useState } from 'react';
import { Heir, HeirBranch, Parcel } from '../types';
import {
  calculateTotalShares,
  computeHeirEntitlements,
  formatCurrency,
  formatArea,
  calculateNetShareFromRelative,
  calculateRelativeShareFromNet,
  calculateBranchInternalShares,
  parseFraction,
} from '../utils/fractionEngine';
import Fraction from 'fraction.js';
import {
  Users,
  UserPlus,
  Trash2,
  Edit3,
  Search,
  AlertTriangle,
  CheckCircle2,
  X,
  GitBranch,
  Network,
  Table as TableIcon,
  Plus,
  Layers,
  Calculator,
  ArrowRight,
  Shield,
  UserCheck,
  Coins,
} from 'lucide-react';

interface HeirManagementProps {
  heirs: Heir[];
  branches: HeirBranch[];
  parcels: Parcel[];
  rootOwnerName?: string;
  rootOwnerTitle?: string;
  generationNames?: Record<number, string>;
  onUpdateHeirs: (heirs: Heir[]) => void;
  onUpdateBranches: (branches: HeirBranch[]) => void;
  onUpdateRootOwner?: (name: string, title?: string) => void;
  onUpdateGenerationNames?: (names: Record<number, string>) => void;
}

interface HeirFormData {
  adSoyad: string;
  tcKimlik: string;
  telefon: string;
  kusak: number;
  kokMurisKolId: string;
  calcMode: 'relative' | 'direct';
  kolIciPayOrani: string;
  hisseOrani: string;
  sadeceNakitIstiyor?: boolean;
  createNewBranch?: boolean;
}

export const HeirManagement: React.FC<HeirManagementProps> = ({
  heirs,
  branches,
  parcels,
  rootOwnerName = '1. Kuşak Mülk Sahibi',
  rootOwnerTitle = '1. Kuşak · Kök Malik',
  generationNames = {
    1: '1. Kuşak (İlk Mülk Sahibi)',
    2: '2. Kuşak (Veraset Kolları)',
    3: '3. Kuşak (Mirasçılar)',
    4: '4. Kuşak (Mirasçılar)',
  },
  onUpdateHeirs,
  onUpdateBranches,
  onUpdateRootOwner,
  onUpdateGenerationNames,
}) => {
  const [viewMode, setViewMode] = useState<'tree' | 'table'>('tree');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingHeir, setEditingHeir] = useState<Heir | null>(null);

  // Root Owner Edit Modal State
  const [isEditRootModalOpen, setIsEditRootModalOpen] = useState(false);
  const [rootFormName, setRootFormName] = useState(rootOwnerName);
  const [rootFormTitle, setRootFormTitle] = useState(rootOwnerTitle);

  // Generation Names Configuration Modal State
  const [isGenModalOpen, setIsGenModalOpen] = useState(false);
  const [genInputs, setGenInputs] = useState<Record<number, string>>({
    1: generationNames[1] || '1. Kuşak (İlk Mülk Sahibi)',
    2: generationNames[2] || '2. Kuşak (Veraset Kolları)',
    3: generationNames[3] || '3. Kuşak (Mirasçılar)',
    4: generationNames[4] || '4. Kuşak (Mirasçılar)',
    5: generationNames[5] || '5. Kuşak (Mirasçılar)',
  });

  // Branch Edit Modal State
  const [editingBranch, setEditingBranch] = useState<HeirBranch | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'warning';
    message: string;
  } | null>(null);
  const [confirmDeleteHeirId, setConfirmDeleteHeirId] = useState<string | null>(null);
  const [confirmDeleteBranchId, setConfirmDeleteBranchId] = useState<string | null>(null);

  // Helper to get formatted generation label
  const getGenerationLabel = (kusak: number): string => {
    return generationNames[kusak] || `${kusak}. Kuşak`;
  };

  // Helper: Find branch root fraction
  const getBranchRootFraction = (branchId: string): string => {
    const br = branches.find((b) => b.id === branchId);
    return br?.kokHisseOrani || '1/3';
  };

  // New Heir Form State
  const initialBranchId = branches[0]?.id || 'Kol-1';
  const initialBranchRoot = getBranchRootFraction(initialBranchId);
  const initialRelativeShare = '1/2';
  const initialNetShare = calculateNetShareFromRelative(initialBranchRoot, initialRelativeShare);

  const [formData, setFormData] = useState<HeirFormData>({
    adSoyad: '',
    tcKimlik: '',
    telefon: '',
    kusak: 3,
    kokMurisKolId: initialBranchId,
    calcMode: 'relative',
    kolIciPayOrani: initialRelativeShare,
    hisseOrani: initialNetShare,
    sadeceNakitIstiyor: false,
    createNewBranch: false,
  });

  // Edit Heir Form Local State
  const [editFormData, setEditFormData] = useState<HeirFormData>({
    adSoyad: '',
    tcKimlik: '',
    telefon: '',
    kusak: 3,
    kokMurisKolId: initialBranchId,
    calcMode: 'relative',
    kolIciPayOrani: '1/2',
    hisseOrani: '1/6',
    sadeceNakitIstiyor: false,
  });

  // Calculate Fraction Statistics & Dynamic Entitlements
  const shareStats = calculateTotalShares(heirs);
  const { totalPortfolioTL, totalPortfolioM2, updatedHeirs } = computeHeirEntitlements(
    heirs,
    parcels
  );

  // Filtered Heirs
  const filteredHeirs = updatedHeirs.filter((h) => {
    const matchesSearch =
      h.adSoyad.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (h.tcKimlik && h.tcKimlik.includes(searchQuery));
    return matchesSearch;
  });

  // Open add modal pre-selecting a specific branch and target generation
  const handleOpenAddForBranch = (branchId: string, defaultKusak: number = 3) => {
    const br = branches.find((b) => b.id === branchId);
    const branchRoot = br?.kokHisseOrani || '1/3';
    const heirsInBranch = heirs.filter((h) => h.kokMurisKolId === branchId);
    const branchStats = calculateBranchInternalShares(heirsInBranch, branchRoot);

    let defaultRelative = defaultKusak === 2 ? '1/1' : '1/2';
    if (defaultKusak >= 3) {
      const one = new Fraction(1);
      const remaining = one.sub(branchStats.totalInternalFraction);
      if (remaining.equals(one)) {
        defaultRelative = '1/1';
      } else if (remaining.valueOf() > 0 && remaining.valueOf() < 1) {
        defaultRelative = remaining.toFraction(true);
      }
    }

    const calculatedNet = calculateNetShareFromRelative(branchRoot, defaultRelative);
    const allBranchesHaveHeirs =
      branches.length > 0 &&
      branches.every((b) => heirs.some((h) => h.kokMurisKolId === b.id));

    setFormData({
      adSoyad: '',
      tcKimlik: '',
      telefon: '',
      kusak: defaultKusak,
      kokMurisKolId: branchId,
      calcMode: defaultKusak === 2 ? 'direct' : 'relative',
      kolIciPayOrani: defaultRelative,
      hisseOrani: calculatedNet,
      sadeceNakitIstiyor: false,
      createNewBranch: defaultKusak === 2 && allBranchesHaveHeirs,
    });
    setIsAddModalOpen(true);
  };

  // Promote a single 2. Kuşak branch directly as a terminal heir (no 3. Kuşak needed)
  const handlePromoteBranchAsDirectHeir = (branch: HeirBranch) => {
    const existing = heirs.filter((h) => h.kokMurisKolId === branch.id);
    if (existing.length > 0) {
      setFeedbackBanner({
        type: 'warning',
        message: `${branch.adSoyad} kolunda zaten kayıtlı mirasçı bulunmaktadır.`,
      });
      return;
    }

    const rootShare = branch.kokHisseOrani?.trim() || '1/3';
    const newHeir: Heir = {
      id: 'h_' + Math.random().toString(36).substring(2, 9),
      adSoyad: branch.adSoyad.trim() || '2. Kuşak Malik',
      tcKimlik: '',
      telefon: '',
      kusak: 2,
      kokMurisKolId: branch.id,
      kolIciPayOrani: '1/1',
      hisseOrani: rootShare,
      sadeceNakitIstiyor: false,
    };

    onUpdateHeirs([...heirs, newHeir]);
    setFeedbackBanner({
      type: 'success',
      message: `${branch.adSoyad} doğrudan 2. Kuşak mirasçı (malik) olarak eklendi.`,
    });
  };

  // Promote all empty 2. Kuşak branches directly as terminal heirs
  const handlePromoteAllEmptyBranchesToDirectHeirs = () => {
    const emptyBranches = branches.filter(
      (b) => !heirs.some((h) => h.kokMurisKolId === b.id)
    );
    if (emptyBranches.length === 0) return;

    const promotedHeirs: Heir[] = emptyBranches.map((branch) => ({
      id: 'h_' + Math.random().toString(36).substring(2, 9),
      adSoyad: branch.adSoyad.trim() || '2. Kuşak Malik',
      tcKimlik: '',
      telefon: '',
      kusak: 2,
      kokMurisKolId: branch.id,
      kolIciPayOrani: '1/1',
      hisseOrani: branch.kokHisseOrani?.trim() || '1/3',
      sadeceNakitIstiyor: false,
    }));

    onUpdateHeirs([...heirs, ...promotedHeirs]);
    setFeedbackBanner({
      type: 'success',
      message: `${promotedHeirs.length} adet 2. Kuşak kolu alt kuşak olmaksızın doğrudan mirasçı olarak aktarıldı.`,
    });
  };

  // When changing branch or relative share in Add Form
  const handleFormDataBranchChange = (branchId: string) => {
    const branchRoot = getBranchRootFraction(branchId);
    let net = formData.hisseOrani;
    if (formData.calcMode === 'relative') {
      net = calculateNetShareFromRelative(branchRoot, formData.kolIciPayOrani || '1/1');
    } else {
      const rel = calculateRelativeShareFromNet(formData.hisseOrani || '1/6', branchRoot);
      setFormData((prev) => ({
        ...prev,
        kokMurisKolId: branchId,
        kolIciPayOrani: rel,
      }));
      return;
    }
    setFormData((prev) => ({
      ...prev,
      kokMurisKolId: branchId,
      hisseOrani: net,
    }));
  };

  const handleFormDataRelativeShareChange = (relShare: string) => {
    const branchRoot = getBranchRootFraction(formData.kokMurisKolId);
    const net = calculateNetShareFromRelative(branchRoot, relShare);
    setFormData((prev) => ({
      ...prev,
      kolIciPayOrani: relShare,
      hisseOrani: net,
    }));
  };

  const handleFormDataDirectNetShareChange = (netShare: string) => {
    const branchRoot = getBranchRootFraction(formData.kokMurisKolId);
    const rel = calculateRelativeShareFromNet(netShare, branchRoot);
    setFormData((prev) => ({
      ...prev,
      hisseOrani: netShare,
      kolIciPayOrani: rel,
    }));
  };

  // Open Edit Modal for Heir
  const handleOpenEditHeir = (heir: Heir) => {
    setEditingHeir(heir);
    const branchRoot = getBranchRootFraction(heir.kokMurisKolId);
    const relShare = heir.kolIciPayOrani || calculateRelativeShareFromNet(heir.hisseOrani, branchRoot);

    setEditFormData({
      adSoyad: heir.adSoyad,
      tcKimlik: heir.tcKimlik || '',
      telefon: heir.telefon || '',
      kusak: heir.kusak,
      kokMurisKolId: heir.kokMurisKolId,
      calcMode: 'relative',
      kolIciPayOrani: relShare,
      hisseOrani: heir.hisseOrani,
      sadeceNakitIstiyor: !!heir.sadeceNakitIstiyor,
    });
  };

  const handleEditBranchChange = (branchId: string) => {
    const branchRoot = getBranchRootFraction(branchId);
    let net = editFormData.hisseOrani;
    if (editFormData.calcMode === 'relative') {
      net = calculateNetShareFromRelative(branchRoot, editFormData.kolIciPayOrani || '1/1');
    }
    setEditFormData((prev) => ({
      ...prev,
      kokMurisKolId: branchId,
      hisseOrani: net,
    }));
  };

  const handleEditRelativeShareChange = (relShare: string) => {
    const branchRoot = getBranchRootFraction(editFormData.kokMurisKolId);
    const net = calculateNetShareFromRelative(branchRoot, relShare);
    setEditFormData((prev) => ({
      ...prev,
      kolIciPayOrani: relShare,
      hisseOrani: net,
    }));
  };

  const handleEditDirectNetShareChange = (netShare: string) => {
    const branchRoot = getBranchRootFraction(editFormData.kokMurisKolId);
    const rel = calculateRelativeShareFromNet(netShare, branchRoot);
    setEditFormData((prev) => ({
      ...prev,
      hisseOrani: netShare,
      kolIciPayOrani: rel,
    }));
  };

  // Save New Heir (supports both terminal 2. Kuşak and 3.+ Kuşak)
  const handleCreateHeir = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.adSoyad || !formData.hisseOrani) return;

    const kusakNum = Number(formData.kusak) || 3;
    const trimmedName = formData.adSoyad.trim();
    const netShare = formData.hisseOrani.trim();

    if (kusakNum === 2 && formData.createNewBranch) {
      const nextIdx = branches.length + 1;
      const newBranchId = `Kol-${nextIdx}-${Date.now().toString(36).slice(-3)}`;
      const newBranch: HeirBranch = {
        id: newBranchId,
        adSoyad: trimmedName,
        kokHisseOrani: netShare,
      };
      const newHeir: Heir = {
        id: 'h_' + Math.random().toString(36).substring(2, 9),
        adSoyad: trimmedName,
        tcKimlik: formData.tcKimlik?.trim() || '',
        telefon: formData.telefon?.trim() || '',
        kusak: 2,
        kokMurisKolId: newBranchId,
        kolIciPayOrani: '1/1',
        hisseOrani: netShare,
        sadeceNakitIstiyor: !!formData.sadeceNakitIstiyor,
      };
      onUpdateBranches([...branches, newBranch]);
      onUpdateHeirs([...heirs, newHeir]);
      setIsAddModalOpen(false);
      setFeedbackBanner({
        type: 'success',
        message: `${trimmedName} yeni 2. Kuşak kolu ve doğrudan mirasçı olarak eklendi.`,
      });
      return;
    }

    const targetBranchId = formData.kokMurisKolId || branches[0]?.id || 'Kol-1';
    const targetBranch = branches.find((b) => b.id === targetBranchId);
    const branchHasHeirs = heirs.some((h) => h.kokMurisKolId === targetBranchId);

    // If adding a direct 2. Kuşak heir to an empty branch with generic placeholder name, sync branch name & root share
    if (kusakNum === 2 && targetBranch && !branchHasHeirs) {
      const isGenericName = /^\d+\.\s*Veraset Kolu$/i.test(targetBranch.adSoyad.trim());
      const updatedBranches = branches.map((b) =>
        b.id === targetBranchId
          ? {
              ...b,
              adSoyad: isGenericName ? trimmedName : b.adSoyad,
              kokHisseOrani:
                formData.calcMode === 'direct' ? netShare : b.kokHisseOrani,
            }
          : b
      );
      onUpdateBranches(updatedBranches);
    }

    const newHeir: Heir = {
      id: 'h_' + Math.random().toString(36).substring(2, 9),
      adSoyad: trimmedName,
      tcKimlik: formData.tcKimlik?.trim() || '',
      telefon: formData.telefon?.trim() || '',
      kusak: kusakNum,
      kokMurisKolId: targetBranchId,
      kolIciPayOrani: kusakNum === 2 ? '1/1' : formData.kolIciPayOrani.trim(),
      hisseOrani: netShare,
      sadeceNakitIstiyor: !!formData.sadeceNakitIstiyor,
    };

    onUpdateHeirs([...heirs, newHeir]);
    setIsAddModalOpen(false);
  };

  // Save Edit Heir
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHeir) return;

    const nextKusak = Number(editFormData.kusak) || 3;
    const nextBranchId = editFormData.kokMurisKolId;
    const nextNet = editFormData.hisseOrani.trim();
    const nextRel = nextKusak === 2 ? '1/1' : editFormData.kolIciPayOrani.trim();

    // If this is a sole direct 2. Kuşak heir on the branch and root share changed directly, keep branch in sync
    const branchHeirsCount = heirs.filter((h) => h.kokMurisKolId === nextBranchId).length;
    if (nextKusak === 2 && branchHeirsCount === 1) {
      const updatedBranches = branches.map((b) =>
        b.id === nextBranchId
          ? {
              ...b,
              kokHisseOrani: nextNet,
            }
          : b
      );
      onUpdateBranches(updatedBranches);
    }

    const updated = heirs.map((h) =>
      h.id === editingHeir.id
        ? {
            ...h,
            adSoyad: editFormData.adSoyad.trim(),
            tcKimlik: editFormData.tcKimlik?.trim() || '',
            telefon: editFormData.telefon?.trim() || '',
            kusak: nextKusak,
            kokMurisKolId: nextBranchId,
            kolIciPayOrani: nextRel,
            hisseOrani: nextNet,
            sadeceNakitIstiyor: !!editFormData.sadeceNakitIstiyor,
          }
        : h
    );
    onUpdateHeirs(updated);
    setEditingHeir(null);
  };

  // Delete Heir
  const handleDeleteHeir = (id: string) => {
    onUpdateHeirs(heirs.filter((h) => h.id !== id));
    setConfirmDeleteHeirId(null);
  };

  // Add a new branch (Veraset Kolu)
  const handleAddBranch = () => {
    const bNum = branches.length + 1;
    const usedFraction = branches.reduce(
      (sum, b) => sum.add(parseFraction(b.kokHisseOrani)),
      new Fraction(0)
    );
    const remaining = new Fraction(1).sub(usedFraction);
    const defaultRoot =
      remaining.valueOf() > 0 && remaining.valueOf() <= 1
        ? remaining.toFraction(true)
        : '1/3';

    const newBranch: HeirBranch = {
      id: `Kol-${bNum}-${Date.now().toString(36).slice(-3)}`,
      adSoyad: `${bNum}. Veraset Kolu`,
      kokHisseOrani: defaultRoot,
    };
    onUpdateBranches([...branches, newBranch]);
    setConfirmDeleteBranchId(null);
  };

  // Save Branch Edit (both name and root fraction)
  const handleSaveBranchEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;

    const updated = branches.map((b) => (b.id === editingBranch.id ? editingBranch : b));
    onUpdateBranches(updated);
    setEditingBranch(null);
  };

  // Remove a branch if no heirs attached
  const handleDeleteBranch = (branchId: string) => {
    const heirsInBranch = heirs.filter((h) => h.kokMurisKolId === branchId);
    if (heirsInBranch.length > 0) {
      setFeedbackBanner({
        type: 'warning',
        message: `Bu kolda ${heirsInBranch.length} kayıtlı mirasçı bulunmaktadır. Önce mirasçıları silmeli veya başka kola taşımalısınız.`,
      });
      setConfirmDeleteBranchId(null);
      return;
    }
    onUpdateBranches(branches.filter((b) => b.id !== branchId));
    setConfirmDeleteBranchId(null);
  };

  // Save Root Owner Info
  const handleSaveRootOwner = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateRootOwner) {
      onUpdateRootOwner(rootFormName.trim() || '1. Kuşak Mülk Sahibi', rootFormTitle.trim());
    }
    setIsEditRootModalOpen(false);
  };

  // Save Generation Names
  const handleSaveGenerationNames = (e: React.FormEvent) => {
    e.preventDefault();
    if (onUpdateGenerationNames) {
      onUpdateGenerationNames(genInputs);
    }
    setIsGenModalOpen(false);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Network className="w-5 h-5 text-blue-600" />
            Mirasçı Soyağacı ve Kademeli Hisse Matrisi
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            1. Kuşaktan doğrudan 2. Kuşak mirasçılara veya daha alt kuşaklara (3., 4. kuşak...) intikal eden hisseleri yönetin. Her senaryo 3. Kuşağa devam etmek zorunda değildir.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Generation Names Config Button */}
          <button
            onClick={() => {
              setGenInputs({
                1: generationNames[1] || '1. Kuşak (İlk Mülk Sahibi)',
                2: generationNames[2] || '2. Kuşak (Veraset Kolları)',
                3: generationNames[3] || '3. Kuşak (Mirasçılar)',
                4: generationNames[4] || '4. Kuşak (Mirasçılar)',
                5: generationNames[5] || '5. Kuşak (Mirasçılar)',
              });
              setIsGenModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition shadow-sm"
            title="Kuşaklara dilediğiniz özel isimleri verin"
          >
            <Layers className="w-3.5 h-3.5 text-indigo-600" />
            Kuşak İsimlerini Düzenle
          </button>

          {/* View Toggle */}
          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('tree')}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition ${
                viewMode === 'tree'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              Soyağacı
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              Cetvel / Tablo
            </button>
          </div>

          <button
            onClick={() => handleOpenAddForBranch(branches[0]?.id || 'Kol-1')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            Yeni Mirasçı Ekle
          </button>
        </div>
      </div>

      {/* Inline Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
          }`}
        >
          <span className="font-medium">{feedbackBanner.message}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Fraction Status Banner */}
      <div
        className={`p-4 rounded-xl border flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs ${
          shareStats.isComplete
            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
            : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {shareStats.isComplete ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          )}
          <div>
            <div className="font-bold text-sm">
              {shareStats.isComplete
                ? 'Genel Portföy Hisse Dağılımı Tam ve Doğrulanmış (1/1 = %100)'
                : `Toplam Hisse Dağılımı: ${shareStats.totalString} (%${shareStats.percentage})`}
            </div>
            <div className="text-[11px] mt-0.5 opacity-90">
              {shareStats.isComplete
                ? 'Tüm mirasçıların rasyonel hisse toplamı tam 1/1 bütün etmekte, yuvarlama hatası bulunmamaktadır.'
                : `Hisse toplamı 1 tam etmemektedir. Kalan/Fark: ${shareStats.differenceFraction.toFraction(true)}`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 font-mono text-xs">
          <div>
            <span className="text-[10px] block opacity-75 uppercase">Toplam Malik</span>
            <strong className="text-base">{heirs.length} Kişi</strong>
          </div>
          <div>
            <span className="text-[10px] block opacity-75 uppercase">Toplam Portföy</span>
            <strong className="text-base">{formatCurrency(totalPortfolioTL)}</strong>
          </div>
        </div>
      </div>

      {/* Direct 2. Kuşak Promotion Banner when empty branches exist */}
      {branches.some((b) => !heirs.some((h) => h.kokMurisKolId === b.id)) && (
        <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-bold text-blue-950 dark:text-blue-200 flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
              Senaryo 2. Kuşakta Bitiyor mu? (Alt Kuşak Zorunlu Değil)
            </div>
            <p className="text-[11px] text-blue-800/90 dark:text-blue-300/90">
              3. Kuşak alt mirasçı girmek zorunda değilsiniz. Henüz mirasçı atanmamış 2. Kuşak kollarını tek tıkla doğrudan mirasçı (malik) yaparak taksim ve noter aşamasına geçebilirsiniz.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePromoteAllEmptyBranchesToDirectHeirs}
            className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition shadow-sm"
          >
            <UserCheck className="w-3.5 h-3.5" />
            2. Kuşak Kollarını Doğrudan Mirasçı Yap
          </button>
        </div>
      )}

      {/* Search Bar & Branch Action */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Mirasçı adı veya T.C. Kimlik ile filtrele..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
        </div>

        <button
          onClick={handleAddBranch}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition whitespace-nowrap"
        >
          <GitBranch className="w-3.5 h-3.5 text-blue-600" />
          + Yeni Veraset Kolu Ekle
        </button>
      </div>

      {/* VIEW 1: SOYAĞACI (FAMILY TREE) VIEW */}
      {viewMode === 'tree' && (
        <div className="bg-slate-50/50 dark:bg-slate-900/40 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-8 overflow-x-auto">
          {/* ROOT LEVEL: 1. KUŞAK İLK MÜLK SAHİBİ */}
          <div className="flex flex-col items-center">
            <div className="relative z-10 bg-gradient-to-b from-blue-900 to-indigo-950 text-white px-6 py-4 rounded-2xl shadow-lg border border-blue-800 text-center max-w-md w-full group">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-200 block text-left">
                  {rootOwnerTitle || getGenerationLabel(1)}
                </span>
                <button
                  onClick={() => {
                    setRootFormName(rootOwnerName);
                    setRootFormTitle(rootOwnerTitle);
                    setIsEditRootModalOpen(true);
                  }}
                  className="p-1 text-blue-300 hover:text-white rounded hover:bg-blue-800/60 transition"
                  title="1. Kuşak İlk Mülk Sahibi Bilgilerini Düzenle"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>

              <h2 className="text-base font-extrabold tracking-tight mt-0.5">
                {rootOwnerName}
              </h2>

              <div className="mt-2 pt-2 border-t border-blue-800/80 flex items-center justify-around text-xs font-mono">
                <div>
                  <span className="text-[10px] text-blue-300 block">Toplam Tereke</span>
                  <strong>{formatCurrency(totalPortfolioTL)}</strong>
                </div>
                <div className="w-px h-6 bg-blue-800" />
                <div>
                  <span className="text-[10px] text-blue-300 block">Toplam Malik</span>
                  <strong>{heirs.length} Mirasçı</strong>
                </div>
                <div className="w-px h-6 bg-blue-800" />
                <div>
                  <span className="text-[10px] text-blue-300 block">Kök Hissesi</span>
                  <strong>1/1 (Tam)</strong>
                </div>
              </div>
            </div>

            {/* Vertical connector from Root */}
            <div className="w-0.5 h-8 bg-blue-300 dark:bg-blue-700" />
          </div>

          {/* LEVEL 2: 2. KUŞAK VERASET KOLLARI VE ONLARA BAĞLI MİRASÇILAR */}
          <div className="relative">
            {/* Horizontal distributor bar across branches */}
            {branches.length > 1 && (
              <div className="hidden lg:block absolute top-0 left-12 right-12 h-0.5 bg-blue-200 dark:bg-blue-800 -mt-0.5" />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              {branches.map((branch, bIdx) => {
                const branchHeirs = filteredHeirs.filter(
                  (h) => h.kokMurisKolId === branch.id
                );
                const branchTotalTL = branchHeirs.reduce(
                  (acc, h) => acc + (h.hakEdilenTL || 0),
                  0
                );

                // Internal distribution stats for this branch
                const branchStats = calculateBranchInternalShares(
                  branchHeirs,
                  branch.kokHisseOrani
                );

                return (
                  <div
                    key={branch.id}
                    className="flex flex-col items-center space-y-4"
                  >
                    {/* Branch Header Card (2. Kuşak Veraset Kolu) */}
                    <div className="w-full bg-white dark:bg-slate-900 rounded-xl p-4 border border-blue-200 dark:border-blue-900 shadow-sm text-center relative group">
                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                          {getGenerationLabel(2)} · Kol {bIdx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setEditingBranch(branch)}
                            className="p-1 text-slate-400 hover:text-blue-600 transition"
                            title="Bu veraset kolunun adını ve kök hissesini düzenle"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {branchHeirs.length === 0 && (
                            confirmDeleteBranchId === branch.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBranch(branch.id)}
                                  className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-red-600 text-white hover:bg-red-700"
                                >
                                  Sil
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteBranchId(null)}
                                  className="px-1.5 py-0.5 text-[10px] text-slate-500 hover:text-slate-700"
                                >
                                  İptal
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setConfirmDeleteBranchId(branch.id)}
                                className="text-slate-400 hover:text-red-500 p-1 transition"
                                title="Bu boş veraset kolunu sil"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                        {branch.adSoyad}
                      </h3>

                      {/* Branch Root Share Indicator */}
                      <div className="mt-1 flex items-center justify-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          Kök Hisse: {branch.kokHisseOrani}
                          <span className="text-[10px] font-normal opacity-75">
                            (%{Math.round(parseFraction(branch.kokHisseOrani).valueOf() * 1000) / 10})
                          </span>
                        </span>
                      </div>

                      {/* Internal Branch Distribution Status */}
                      <div className="mt-2.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-[11px]">
                        <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                          <span>Kol İçi Pay Dağılımı:</span>
                          <span
                            className={`font-mono font-bold ${
                              branchStats.isComplete
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {branchStats.totalInternalString} (%{branchStats.percentage})
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] text-right font-medium text-slate-500">
                          {branchStats.isComplete ? (
                            <span className="text-emerald-600 dark:text-emerald-400 flex items-center justify-end gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              {branchHeirs.length === 1 && branchHeirs[0].kusak === 2
                                ? 'Doğrudan 2. Kuşak malik olarak atandı'
                                : 'Kol hissesi eksiksiz paylaştırıldı'}
                            </span>
                          ) : (
                            <span className="text-amber-600 dark:text-amber-400">
                              Kalan Pay: {new Fraction(1).sub(branchStats.totalInternalFraction).toFraction(true)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 text-[11px] font-mono text-slate-500 dark:text-slate-400 flex items-center justify-around bg-slate-50/50 dark:bg-slate-800/40 py-1.5 rounded-lg">
                        <span>{branchHeirs.length} Mirasçı</span>
                        <span>·</span>
                        <span className="font-bold text-blue-700 dark:text-blue-300">
                          {formatCurrency(branchTotalTL)}
                        </span>
                      </div>

                      {/* Branch Action Buttons */}
                      {branchHeirs.length === 0 ? (
                        <div className="mt-3 space-y-2">
                          <button
                            type="button"
                            onClick={() => handlePromoteBranchAsDirectHeir(branch)}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            2. Kuşağı Doğrudan Mirasçı Yap
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenAddForBranch(branch.id, 3)}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-dashed border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs font-semibold transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Alt Kuşak Ekle (3. Kuşak+)
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenAddForBranch(branch.id, 3)}
                          className="mt-3 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-dashed border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-xs font-semibold transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {branchHeirs.length === 1 && branchHeirs[0].kusak === 2
                            ? 'İsteğe Bağlı: Alt Kuşak (3.+) Ekle'
                            : 'Bu Kola Mirasçı Ekle'}
                        </button>
                      )}
                    </div>

                    {/* Connector line down to heirs */}
                    <div className="w-0.5 h-4 bg-slate-300 dark:bg-slate-700" />

                    {/* Heirs Cards under this branch */}
                    <div className="w-full space-y-3">
                      {branchHeirs.length === 0 ? (
                        <div className="p-4 bg-white/60 dark:bg-slate-900/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center text-[11px] text-slate-500 dark:text-slate-400">
                          Alt kuşak girilmedi. Senaryo 2. kuşakta bitiyorsa yukarıdan bu kolu doğrudan mirasçı yapabilirsiniz.
                        </div>
                      ) : (
                        branchHeirs.map((heir) => {
                          const relDisplay = heir.kolIciPayOrani || calculateRelativeShareFromNet(heir.hisseOrani, branch.kokHisseOrani);

                          return (
                            <div
                              key={heir.id}
                              className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-blue-300 dark:hover:border-blue-700 transition relative"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <span className="inline-block text-[10px] font-semibold text-slate-500 uppercase">
                                    {getGenerationLabel(heir.kusak)}
                                    {heir.kusak === 2 ? ' · Son Malik' : ''}
                                  </span>
                                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                    {heir.adSoyad}
                                  </h4>
                                  {heir.tcKimlik && (
                                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                      T.C.: {heir.tcKimlik}
                                    </div>
                                  )}
                                  {heir.sadeceNakitIstiyor && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800 mt-1">
                                      <Coins className="w-3 h-3 shrink-0" />
                                      Sadece Nakit İstiyor (Tapu Almaz)
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    onClick={() => handleOpenEditHeir(heir)}
                                    className="p-1 text-slate-400 hover:text-blue-600 transition"
                                    title="Düzenle"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  {confirmDeleteHeirId === heir.id ? (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteHeir(heir.id)}
                                        className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-red-600 text-white hover:bg-red-700"
                                      >
                                        Sil
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteHeirId(null)}
                                        className="px-1 py-0.5 text-[10px] text-slate-500"
                                      >
                                        İptal
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => setConfirmDeleteHeirId(heir.id)}
                                      className="p-1 text-slate-400 hover:text-red-600 transition"
                                      title="Sil"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Hierarchical Fraction Badge & Calculation Breakdown */}
                              <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                                <div className="flex items-center justify-between text-xs font-mono">
                                  <div>
                                    <span className="text-[10px] text-slate-400 block font-sans">
                                      Koldaki Payı
                                    </span>
                                    <span className="font-bold text-slate-700 dark:text-slate-300">
                                      {relDisplay}
                                    </span>
                                  </div>

                                  <div className="text-right">
                                    <span className="text-[10px] text-slate-400 block font-sans">
                                      Net Portföy Hissesi
                                    </span>
                                    <span className="font-bold text-blue-700 dark:text-blue-400 text-sm">
                                      {heir.hisseOrani}
                                    </span>
                                  </div>
                                </div>

                                {/* Math Trace formula */}
                                <div className="mt-1 text-[10px] font-mono text-slate-500 bg-slate-50 dark:bg-slate-800/50 px-2 py-0.5 rounded flex items-center justify-between">
                                  <span>Hesap:</span>
                                  <span className="text-blue-600 dark:text-blue-400">
                                    {branch.kokHisseOrani} (Kol) × {relDisplay} (Pay) = {heir.hisseOrani}
                                  </span>
                                </div>
                              </div>

                              <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-mono">
                                <div>
                                  <span className="text-[10px] text-slate-400 block font-sans">
                                    Eşdeğer Alan
                                  </span>
                                  <span className="text-slate-700 dark:text-slate-300">
                                    {formatArea(heir.hakEdilenM2 || 0)}
                                  </span>
                                </div>

                                <div className="text-right">
                                  <span className="text-[10px] text-slate-400 block font-sans">
                                    Hak Ediş Tutarı
                                  </span>
                                  <span className="font-bold text-slate-900 dark:text-slate-100">
                                    {formatCurrency(heir.hakEdilenTL || 0)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: TABULAR / CETVEL VIEW */}
      {viewMode === 'table' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Mirasçı Kütüğü ve Kademeli Hak Ediş Cetveli ({filteredHeirs.length})
            </h2>
          </div>

          {filteredHeirs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {heirs.length === 0
                ? 'Henüz mirasçı kaydı bulunmuyor. "Yeni Mirasçı Ekle" butonunu kullanarak ekleyebilirsiniz.'
                : 'Arama kriterlerine uygun mirasçı bulunamadı.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4">Adı Soyadı</th>
                    <th className="py-2.5 px-4">T.C. Kimlik</th>
                    <th className="py-2.5 px-4">Kuşak</th>
                    <th className="py-2.5 px-4">Veraset Kolu & Kök Pay</th>
                    <th className="py-2.5 px-4 text-center font-mono">Koldaki Payı</th>
                    <th className="py-2.5 px-4 text-center font-mono text-blue-700 dark:text-blue-400">Net Tapu Hissesi</th>
                    <th className="py-2.5 px-4 text-right font-mono">Eşdeğer Alan (m²)</th>
                    <th className="py-2.5 px-4 text-right font-mono">Hak Edilen Değer (TL)</th>
                    <th className="py-2.5 px-4 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredHeirs.map((heir) => {
                    const branch = branches.find((b) => b.id === heir.kokMurisKolId);
                    const relDisplay = heir.kolIciPayOrani || (branch ? calculateRelativeShareFromNet(heir.hisseOrani, branch.kokHisseOrani) : '-');

                    return (
                      <tr
                        key={heir.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                          <div>{heir.adSoyad}</div>
                          {heir.sadeceNakitIstiyor && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800 mt-0.5">
                              <Coins className="w-3 h-3 shrink-0" />
                              Sadece Nakit İstiyor
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-400">
                          {heir.tcKimlik || '-'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                          {getGenerationLabel(heir.kusak)}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400">
                          {branch ? (
                            <span>
                              {branch.adSoyad}{' '}
                              <strong className="text-slate-900 dark:text-slate-100 font-mono">
                                ({branch.kokHisseOrani})
                              </strong>
                            </span>
                          ) : (
                            heir.kokMurisKolId
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono font-medium text-slate-800 dark:text-slate-200">
                          {relDisplay}
                        </td>
                        <td className="py-2.5 px-4 text-center font-mono font-bold text-blue-700 dark:text-blue-400 bg-blue-50/30 dark:bg-blue-950/20">
                          {heir.hisseOrani}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatArea(heir.hakEdilenM2 || 0)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-slate-100">
                          {formatCurrency(heir.hakEdilenTL || 0)}
                        </td>
                        <td className="py-2.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => handleOpenEditHeir(heir)}
                            className="p-1 text-slate-400 hover:text-blue-600 transition"
                            title="Düzenle"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteHeirId === heir.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteHeir(heir.id)}
                                className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-red-600 text-white hover:bg-red-700"
                              >
                                Sil
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteHeirId(null)}
                                className="px-1 py-0.5 text-[10px] text-slate-500"
                              >
                                İptal
                              </button>
                            </span>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteHeirId(heir.id)}
                              className="p-1 text-slate-400 hover:text-red-600 transition"
                              title="Sil"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal 1: 1. Kuşak İlk Mülk Sahibi Düzenleme Modalı */}
      {isEditRootModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveRootOwner}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600" />
                1. Kuşak Mülk Sahibi Bilgileri
              </h3>
              <button
                type="button"
                onClick={() => setIsEditRootModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                1. Kuşak Mülk Sahibi Adı
              </label>
              <input
                type="text"
                placeholder="Örn: Ahmet Yılmaz, İlk Mülk Sahibi"
                value={rootFormName}
                onChange={(e) => setRootFormName(e.target.value)}
                className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-bold"
                required
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Kuşak Başlığı / Etiketi
              </label>
              <input
                type="text"
                placeholder="Örn: 1. Kuşak · Kök Malik"
                value={rootFormTitle}
                onChange={(e) => setRootFormTitle(e.target.value)}
                className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsEditRootModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 2: Kuşak İsimlerini Düzenleme Modalı */}
      {isGenModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveGenerationNames}
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                Kuşak İsimlerini Özelleştir
              </h3>
              <button
                type="button"
                onClick={() => setIsGenModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Her kuşağa özel isim belirleyebilirsiniz.
            </p>

            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((kNum) => (
                <div key={kNum} className="flex items-center gap-3">
                  <span className="w-20 text-xs font-bold text-slate-700 dark:text-slate-300">
                    {kNum}. Kuşak:
                  </span>
                  <input
                    type="text"
                    value={genInputs[kNum] || ''}
                    placeholder={`${kNum}. Kuşak`}
                    onChange={(e) =>
                      setGenInputs({
                        ...genInputs,
                        [kNum]: e.target.value,
                      })
                    }
                    className="flex-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsGenModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                Kuşak İsimlerini Kaydet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 3: Veraset Kolu Düzenleme Modalı (Adı ve Kök Hissesi) */}
      {editingBranch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveBranchEdit}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-blue-600" />
                Veraset Kolunu ve Kök Hissesini Düzenle
              </h3>
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Veraset Kolu Adı
              </label>
              <input
                type="text"
                placeholder="Örn: 1. Veraset Kolu, Ahmet Kolu"
                value={editingBranch.adSoyad}
                onChange={(e) =>
                  setEditingBranch({ ...editingBranch, adSoyad: e.target.value })
                }
                className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                required
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Kök Hisse Oranı (Kesir)
              </label>
              <input
                type="text"
                placeholder="Örn: 1/3, 1/4, 2/7"
                value={editingBranch.kokHisseOrani}
                onChange={(e) =>
                  setEditingBranch({ ...editingBranch, kokHisseOrani: e.target.value })
                }
                className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold"
                required
              />
              <span className="text-[10px] text-slate-400 block mt-1">
                Bu kolun 1. Kuşaktan aldığı toplam kök hissesidir (örn: 1/3). Bu oran değiştirildiğinde, bu kola bağlı mirasçıların net hisseleri otomatik olarak güncellenir.
              </span>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingBranch(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                Kaydet ve Güncelle
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 4: Yeni Mirasçı Ekle Modalı (Kademeli Hisse Çarpımı ile) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateHeir}
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 my-8"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Calculator className="w-4 h-4 text-blue-600" />
                Yeni Mirasçı Ekle (Kademeli Hisse Hesabı)
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Adı Soyadı
              </label>
              <input
                type="text"
                placeholder="Örn: Ahmet Yılmaz"
                value={formData.adSoyad}
                onChange={(e) => setFormData({ ...formData, adSoyad: e.target.value })}
                className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  T.C. Kimlik No
                </label>
                <input
                  type="text"
                  maxLength={11}
                  placeholder="11 haneli T.C."
                  value={formData.tcKimlik}
                  onChange={(e) => setFormData({ ...formData, tcKimlik: e.target.value })}
                  className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Kuşak
                </label>
                <select
                  value={formData.kusak}
                  onChange={(e) => {
                    const nextK = Number(e.target.value);
                    const branchRoot = getBranchRootFraction(formData.kokMurisKolId);
                    if (nextK === 2) {
                      setFormData({
                        ...formData,
                        kusak: 2,
                        calcMode: 'direct',
                        kolIciPayOrani: '1/1',
                        hisseOrani: branchRoot,
                      });
                    } else {
                      const rel = formData.kolIciPayOrani === '1/1' ? '1/2' : formData.kolIciPayOrani;
                      setFormData({
                        ...formData,
                        kusak: nextK,
                        createNewBranch: false,
                        calcMode: 'relative',
                        kolIciPayOrani: rel,
                        hisseOrani: calculateNetShareFromRelative(branchRoot, rel),
                      });
                    }
                  }}
                  className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value={2}>{getGenerationLabel(2)} (Doğrudan Malik)</option>
                  <option value={3}>{getGenerationLabel(3)}</option>
                  <option value={4}>{getGenerationLabel(4)}</option>
                  <option value={5}>{getGenerationLabel(5)}</option>
                </select>
              </div>
            </div>

            {formData.kusak === 2 ? (
              <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    2. Kuşak Doğrudan Mirasçı Ayarı
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          createNewBranch: false,
                          kolIciPayOrani: '1/1',
                          hisseOrani: getBranchRootFraction(formData.kokMurisKolId),
                        })
                      }
                      className={`px-2 py-0.5 rounded font-medium transition ${
                        !formData.createNewBranch
                          ? 'bg-blue-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Mevcut Kola Bağla
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          createNewBranch: true,
                          kolIciPayOrani: '1/1',
                        })
                      }
                      className={`px-2 py-0.5 rounded font-medium transition ${
                        formData.createNewBranch
                          ? 'bg-blue-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Yeni 2. Kuşak Kolu Aç
                    </button>
                  </div>
                </div>

                {!formData.createNewBranch && (
                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                      Bağlı Olduğu 2. Kuşak Veraset Kolu
                    </label>
                    <select
                      value={formData.kokMurisKolId}
                      onChange={(e) => {
                        const bId = e.target.value;
                        const root = getBranchRootFraction(bId);
                        setFormData({
                          ...formData,
                          kokMurisKolId: bId,
                          kolIciPayOrani: '1/1',
                          hisseOrani: root,
                        });
                      }}
                      className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-blue-700 dark:text-blue-400"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.adSoyad} (Kök Hisse: {b.kokHisseOrani})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                      Doğrudan Miras Hisse Oranı (Kesir)
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: 1/2, 1/3, 1/4"
                      value={formData.hisseOrani}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          kolIciPayOrani: '1/1',
                          hisseOrani: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2 text-xs rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-mono font-bold text-blue-800 dark:text-blue-200"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                      Net Portföy Payı
                    </label>
                    <div className="w-full mt-1 p-2 text-xs rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 font-mono font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
                      <span>{formData.hisseOrani || '-'}</span>
                      <span className="text-[10px] opacity-75">
                        (%{Math.round(parseFraction(formData.hisseOrani).valueOf() * 10000) / 100})
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Branch Selection */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Bağlı Olduğu Veraset Kolu
                  </label>
                  <select
                    value={formData.kokMurisKolId}
                    onChange={(e) => handleFormDataBranchChange(e.target.value)}
                    className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-blue-700 dark:text-blue-400"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.adSoyad} (Kök Hisse: {b.kokHisseOrani})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Kademeli Hisse Giriş ve Canlı Hesaplama Kartı */}
                <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5 text-blue-600" />
                      Kademeli Hisse Çarpımı
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, calcMode: 'relative' })}
                        className={`px-2 py-0.5 rounded font-medium transition ${
                          formData.calcMode === 'relative'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Koldaki Payı Gir
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, calcMode: 'direct' })}
                        className={`px-2 py-0.5 rounded font-medium transition ${
                          formData.calcMode === 'direct'
                            ? 'bg-blue-600 text-white'
                            : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Doğrudan Net Hisse Gir
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {formData.calcMode === 'relative' ? (
                      <>
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                            Koldaki Miras Payı (Kesir)
                          </label>
                          <input
                            type="text"
                            placeholder="Örn: 1/2, 1/3, 2/5"
                            value={formData.kolIciPayOrani}
                            onChange={(e) => handleFormDataRelativeShareChange(e.target.value)}
                            className="w-full mt-1 p-2 text-xs rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-mono font-bold text-blue-800 dark:text-blue-200"
                            required
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                            Otomatik Net Tapu Hissesi
                          </label>
                          <div className="w-full mt-1 p-2 text-xs rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 font-mono font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
                            <span>{formData.hisseOrani || '-'}</span>
                            <span className="text-[10px] opacity-75">
                              (%{Math.round(parseFraction(formData.hisseOrani).valueOf() * 10000) / 100})
                            </span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                            Doğrudan Net Tapu Hissesi
                          </label>
                          <input
                            type="text"
                            placeholder="Örn: 1/6, 1/9, 3/72"
                            value={formData.hisseOrani}
                            onChange={(e) => handleFormDataDirectNetShareChange(e.target.value)}
                            className="w-full mt-1 p-2 text-xs rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-mono font-bold text-blue-800 dark:text-blue-200"
                            required
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                            Türetilen Koldaki Payı
                          </label>
                          <div className="w-full mt-1 p-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-slate-800 dark:text-slate-200">
                            {formData.kolIciPayOrani || '-'}
                          </div>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Real-time Math Multiplication Box */}
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-100 dark:border-blue-950 flex items-center justify-between text-xs font-mono">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-slate-500 font-sans text-[11px]">Koldan Gelen:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                        {getBranchRootFraction(formData.kokMurisKolId)}
                      </span>
                      <span className="text-slate-400 font-bold">×</span>
                      <span className="text-slate-500 font-sans text-[11px]">Koldaki Pay:</span>
                      <span className="font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded">
                        {formData.kolIciPayOrani || '1/1'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-slate-500 font-sans text-[11px]">Net Tapu Payı:</span>
                      <span className="font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded">
                        {formData.hisseOrani}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Sadece Nakit İstiyor mu Checkbox */}
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex items-start gap-3">
              <input
                type="checkbox"
                id="sadeceNakitIstiyorNew"
                checked={!!formData.sadeceNakitIstiyor}
                onChange={(e) => setFormData({ ...formData, sadeceNakitIstiyor: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="sadeceNakitIstiyorNew" className="text-xs cursor-pointer">
                <span className="font-bold text-slate-900 dark:text-slate-100 block">
                  Taşınmaz Tapusu İstemiyor (Sadece Nakit İvaz Talep Ediyor)
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  İşaretlendiğinde, taksim senaryolarında bu mirasçıya taşınmaz verilmez; hak edişinin tamamı nakit ivaz alacağına dönüştürülür.
                </span>
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                Mirasçıyı Kaydet
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal 5: Mirasçı Bilgilerini Düzenle Modalı (Kademeli Hisse Çarpımı ile) */}
      {editingHeir && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 my-8"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Calculator className="w-4 h-4 text-blue-600" />
                Mirasçı Bilgilerini Düzenle (Kademeli Hisse)
              </h3>
              <button
                type="button"
                onClick={() => setEditingHeir(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Adı Soyadı
              </label>
              <input
                type="text"
                value={editFormData.adSoyad}
                onChange={(e) => setEditFormData({ ...editFormData, adSoyad: e.target.value })}
                className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  T.C. Kimlik No
                </label>
                <input
                  type="text"
                  maxLength={11}
                  value={editFormData.tcKimlik}
                  onChange={(e) => setEditFormData({ ...editFormData, tcKimlik: e.target.value })}
                  className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Kuşak
                </label>
                <select
                  value={editFormData.kusak}
                  onChange={(e) => {
                    const nextK = Number(e.target.value);
                    if (nextK === 2) {
                      setEditFormData({
                        ...editFormData,
                        kusak: 2,
                        calcMode: 'direct',
                        kolIciPayOrani: '1/1',
                      });
                    } else {
                      setEditFormData({
                        ...editFormData,
                        kusak: nextK,
                      });
                    }
                  }}
                  className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value={2}>{getGenerationLabel(2)} (Doğrudan Malik)</option>
                  <option value={3}>{getGenerationLabel(3)}</option>
                  <option value={4}>{getGenerationLabel(4)}</option>
                  <option value={5}>{getGenerationLabel(5)}</option>
                </select>
              </div>
            </div>

            {/* Branch Selection */}
            <div>
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                Bağlı Olduğu Veraset Kolu
              </label>
              <select
                value={editFormData.kokMurisKolId}
                onChange={(e) => handleEditBranchChange(e.target.value)}
                className="w-full mt-1 p-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-blue-700 dark:text-blue-400"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.adSoyad} (Kök Hisse: {b.kokHisseOrani})
                  </option>
                ))}
              </select>
            </div>

            {editFormData.kusak === 2 ? (
              <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    2. Kuşak Doğrudan Malik Hisse Payı
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                      Doğrudan Net Tapu Hissesi (Kesir)
                    </label>
                    <input
                      type="text"
                      placeholder="Örn: 1/2, 1/3, 1/4"
                      value={editFormData.hisseOrani}
                      onChange={(e) =>
                        setEditFormData({
                          ...editFormData,
                          kolIciPayOrani: '1/1',
                          hisseOrani: e.target.value,
                        })
                      }
                      className="w-full mt-1 p-2 text-xs rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-mono font-bold text-blue-800 dark:text-blue-200"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                      Net Portföy Payı
                    </label>
                    <div className="w-full mt-1 p-2 text-xs rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 font-mono font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
                      <span>{editFormData.hisseOrani || '-'}</span>
                      <span className="text-[10px] opacity-75">
                        (%{Math.round(parseFraction(editFormData.hisseOrani).valueOf() * 10000) / 100})
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Kademeli Hisse Giriş ve Canlı Hesaplama Kartı */
              <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-blue-600" />
                    Kademeli Hisse Çarpımı
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setEditFormData({ ...editFormData, calcMode: 'relative' })}
                      className={`px-2 py-0.5 rounded font-medium transition ${
                        editFormData.calcMode === 'relative'
                          ? 'bg-blue-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Koldaki Payı Gir
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditFormData({ ...editFormData, calcMode: 'direct' })}
                      className={`px-2 py-0.5 rounded font-medium transition ${
                        editFormData.calcMode === 'direct'
                          ? 'bg-blue-600 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Doğrudan Net Hisse Gir
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {editFormData.calcMode === 'relative' ? (
                    <>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Koldaki Miras Payı (Kesir)
                        </label>
                        <input
                          type="text"
                          placeholder="Örn: 1/2, 1/3, 2/5"
                          value={editFormData.kolIciPayOrani}
                          onChange={(e) => handleEditRelativeShareChange(e.target.value)}
                          className="w-full mt-1 p-2 text-xs rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-mono font-bold text-blue-800 dark:text-blue-200"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Otomatik Net Tapu Hissesi
                        </label>
                        <div className="w-full mt-1 p-2 text-xs rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 font-mono font-extrabold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
                          <span>{editFormData.hisseOrani || '-'}</span>
                          <span className="text-[10px] opacity-75">
                            (%{Math.round(parseFraction(editFormData.hisseOrani).valueOf() * 10000) / 100})
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Doğrudan Net Tapu Hissesi
                        </label>
                        <input
                          type="text"
                          placeholder="Örn: 1/6, 1/9, 3/72"
                          value={editFormData.hisseOrani}
                          onChange={(e) => handleEditDirectNetShareChange(e.target.value)}
                          className="w-full mt-1 p-2 text-xs rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-mono font-bold text-blue-800 dark:text-blue-200"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 block">
                          Türetilen Koldaki Payı
                        </label>
                        <div className="w-full mt-1 p-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-slate-800 dark:text-slate-200">
                          {editFormData.kolIciPayOrani || '-'}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Real-time Math Multiplication Box */}
                <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-blue-100 dark:border-blue-950 flex items-center justify-between text-xs font-mono">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-slate-500 font-sans text-[11px]">Koldan Gelen:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                      {getBranchRootFraction(editFormData.kokMurisKolId)}
                    </span>
                    <span className="text-slate-400 font-bold">×</span>
                    <span className="text-slate-500 font-sans text-[11px]">Koldaki Pay:</span>
                    <span className="font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded">
                      {editFormData.kolIciPayOrani || '1/1'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-500 font-sans text-[11px]">Net Tapu Payı:</span>
                    <span className="font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded">
                      {editFormData.hisseOrani}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Sadece Nakit İstiyor mu Checkbox */}
            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex items-start gap-3">
              <input
                type="checkbox"
                id="sadeceNakitIstiyorEdit"
                checked={!!editFormData.sadeceNakitIstiyor}
                onChange={(e) =>
                  setEditFormData({ ...editFormData, sadeceNakitIstiyor: e.target.checked })
                }
                className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="sadeceNakitIstiyorEdit" className="text-xs cursor-pointer">
                <span className="font-bold text-slate-900 dark:text-slate-100 block">
                  Taşınmaz Tapusu İstemiyor (Sadece Nakit İvaz Talep Ediyor)
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  İşaretlendiğinde, taksim senaryolarında bu mirasçıya taşınmaz verilmez; hak edişinin tamamı nakit ivaz alacağına dönüştürülür.
                </span>
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditingHeir(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
