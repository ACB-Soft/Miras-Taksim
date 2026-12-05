import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { ParcelAdminItem, ParcelQueryResult } from '../types';
import {
  fetchDistricts,
  fetchNeighborhoods,
  fetchProvinces,
  queryParcelByAdmin,
} from '../services/parcelService';

interface ParcelQueryViewProps {
  onConfirmParcel: (parcel: ParcelQueryResult, birimFiyatTL: number) => void;
  onClose?: () => void;
}

type ActivePicker = 'IL' | 'ILCE' | 'MAHALLE' | null;

export const ParcelQueryView: React.FC<ParcelQueryViewProps> = ({
  onConfirmParcel,
  onClose,
}) => {
  // Administrative hierarchy state (from ACB-Soft/GPS-Plus)
  const [provinces, setProvinces] = useState<ParcelAdminItem[]>([]);
  const [districts, setDistricts] = useState<ParcelAdminItem[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<ParcelAdminItem[]>([]);

  const [selectedIl, setSelectedIl] = useState<ParcelAdminItem | null>(null);
  const [selectedIlce, setSelectedIlce] = useState<ParcelAdminItem | null>(null);
  const [selectedMahalle, setSelectedMahalle] = useState<ParcelAdminItem | null>(null);

  const [adaInput, setAdaInput] = useState('');
  const [parselInput, setParselInput] = useState('');
  const [birimFiyatInput, setBirimFiyatInput] = useState('500');

  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingNeighborhoods, setLoadingNeighborhoods] = useState(false);

  // Searchable picker sheet state
  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  // Query execution state
  const [isQuerying, setIsQuerying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load provinces on mount
  useEffect(() => {
    let active = true;
    setLoadingProvinces(true);
    fetchProvinces()
      .then((items) => {
        if (active) setProvinces(items);
      })
      .catch((err) => {
        if (active) setErrorMessage(err?.message || 'İl listesi yüklenemedi.');
      })
      .finally(() => {
        if (active) setLoadingProvinces(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectIl = async (item: ParcelAdminItem) => {
    setSelectedIl(item);
    setSelectedIlce(null);
    setSelectedMahalle(null);
    setDistricts([]);
    setNeighborhoods([]);
    setErrorMessage(null);
    setActivePicker(null);
    setPickerSearch('');
    setLoadingDistricts(true);
    try {
      const list = await fetchDistricts(item.id);
      setDistricts(list);
    } catch (err: any) {
      setErrorMessage(err?.message || 'İlçe listesi yüklenemedi.');
    } finally {
      setLoadingDistricts(false);
    }
  };

  const handleSelectIlce = async (item: ParcelAdminItem) => {
    setSelectedIlce(item);
    setSelectedMahalle(null);
    setNeighborhoods([]);
    setErrorMessage(null);
    setActivePicker(null);
    setPickerSearch('');
    setLoadingNeighborhoods(true);
    try {
      const list = await fetchNeighborhoods(item.id);
      setNeighborhoods(list);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Mahalle listesi yüklenemedi.');
    } finally {
      setLoadingNeighborhoods(false);
    }
  };

  const handleSelectMahalle = (item: ParcelAdminItem) => {
    setSelectedMahalle(item);
    setErrorMessage(null);
    setActivePicker(null);
    setPickerSearch('');
  };

  const handleAdminQuery = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage(null);

    if (!selectedIl || !selectedIlce || !selectedMahalle) {
      setErrorMessage('Lütfen İl, İlçe ve Mahalle / Köy seçimini tamamlayın.');
      return;
    }

    const cleanParsel = parselInput.trim();
    const cleanAda = adaInput.trim() === '' ? '0' : adaInput.trim();

    if (!cleanParsel || !/^\d{1,10}$/.test(cleanParsel)) {
      setErrorMessage('Lütfen geçerli bir parsel numarası girin.');
      return;
    }
    if (!/^\d{1,10}$/.test(cleanAda)) {
      setErrorMessage('Ada numarası yalnızca rakamlardan oluşmalıdır.');
      return;
    }

    const unitPrice = Math.max(0, Number(birimFiyatInput) || 0);

    setIsQuerying(true);
    try {
      const result = await queryParcelByAdmin(selectedMahalle.id, cleanAda, cleanParsel);
      onConfirmParcel(result, unitPrice);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Parsel sorgulanırken bir hata oluştu.');
    } finally {
      setIsQuerying(false);
    }
  };

  const pickerConfig = useMemo(() => {
    if (activePicker === 'IL') {
      return {
        title: 'İl Seçin',
        items: provinces,
        selectedId: selectedIl?.id,
        onSelect: handleSelectIl,
      };
    }
    if (activePicker === 'ILCE') {
      return {
        title: 'İlçe Seçin',
        items: districts,
        selectedId: selectedIlce?.id,
        onSelect: handleSelectIlce,
      };
    }
    if (activePicker === 'MAHALLE') {
      return {
        title: 'Mahalle / Köy Seçin',
        items: neighborhoods,
        selectedId: selectedMahalle?.id,
        onSelect: handleSelectMahalle,
      };
    }
    return null;
  }, [activePicker, provinces, districts, neighborhoods, selectedIl, selectedIlce, selectedMahalle]);

  const filteredPickerItems = useMemo(() => {
    if (!pickerConfig) return [];
    const q = pickerSearch.trim().toLocaleLowerCase('tr');
    if (!q) return pickerConfig.items;
    return pickerConfig.items.filter((item) => item.text.toLocaleLowerCase('tr').includes(q));
  }, [pickerConfig, pickerSearch]);

  return (
    <div className="relative w-full">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-900 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                TKGM Parsel Sorgula ve İçeri Aktar
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                İl, ilçe, mahalle ve ada/parsel bilgisiyle kadastro sınırını getirin
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4">
          <form onSubmit={handleAdminQuery} className="space-y-4">
            {/* İl Seçimi */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block px-0.5">
                İl
              </label>
              <button
                type="button"
                disabled={loadingProvinces}
                onClick={() => {
                  setPickerSearch('');
                  setActivePicker('IL');
                }}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-60"
              >
                <span
                  className={`text-xs font-semibold truncate ${
                    selectedIl
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {loadingProvinces
                    ? 'İller yükleniyor...'
                    : selectedIl
                    ? selectedIl.text
                    : 'İl seçiniz'}
                </span>
                {loadingProvinces ? (
                  <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
              </button>
            </div>

            {/* İlçe Seçimi */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block px-0.5">
                İlçe
              </label>
              <button
                type="button"
                disabled={!selectedIl || loadingDistricts}
                onClick={() => {
                  setPickerSearch('');
                  setActivePicker('ILCE');
                }}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span
                  className={`text-xs font-semibold truncate ${
                    selectedIlce
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {loadingDistricts
                    ? 'İlçeler yükleniyor...'
                    : selectedIlce
                    ? selectedIlce.text
                    : selectedIl
                    ? 'İlçe seçiniz'
                    : 'Önce il seçiniz'}
                </span>
                {loadingDistricts ? (
                  <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
              </button>
            </div>

            {/* Mahalle / Köy Seçimi */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block px-0.5">
                Mahalle / Köy
              </label>
              <button
                type="button"
                disabled={!selectedIlce || loadingNeighborhoods}
                onClick={() => {
                  setPickerSearch('');
                  setActivePicker('MAHALLE');
                }}
                className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span
                  className={`text-xs font-semibold truncate ${
                    selectedMahalle
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {loadingNeighborhoods
                    ? 'Mahalleler yükleniyor...'
                    : selectedMahalle
                    ? selectedMahalle.text
                    : selectedIlce
                    ? 'Mahalle veya köy seçiniz'
                    : 'Önce ilçe seçiniz'}
                </span>
                {loadingNeighborhoods ? (
                  <Loader2 className="w-3.5 h-3.5 text-slate-400 animate-spin shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
              </button>
            </div>

            {/* Ada ve Parsel Numaraları */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="space-y-1.5">
                <label
                  htmlFor="parcel-ada-input"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block px-0.5"
                >
                  Ada No
                </label>
                <input
                  id="parcel-ada-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={adaInput}
                  onChange={(e) => setAdaInput(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="0"
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono tabular-nums font-bold text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="parcel-no-input"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block px-0.5"
                >
                  Parsel No
                </label>
                <input
                  id="parcel-no-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={parselInput}
                  onChange={(e) => setParselInput(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Örn: 43"
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono tabular-nums font-bold text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="parcel-unit-price-input"
                  className="text-xs font-semibold text-slate-700 dark:text-slate-300 block px-0.5 truncate"
                >
                  Rayiç (TL/m²)
                </label>
                <input
                  id="parcel-unit-price-input"
                  type="number"
                  min="0"
                  value={birimFiyatInput}
                  onChange={(e) => setBirimFiyatInput(e.target.value)}
                  placeholder="500"
                  className="w-full min-h-[44px] px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-mono tabular-nums font-bold text-xs text-slate-900 dark:text-slate-100 outline-none focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 transition-all"
                />
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 px-0.5 leading-relaxed">
              Köy veya ada numarası bulunmayan taşınmazlar için Ada alanını boş bırakabilir veya 0 yazabilirsiniz.
            </p>

            <button
              type="submit"
              disabled={isQuerying || !selectedMahalle || !parselInput.trim()}
              className="w-full min-h-[46px] px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white rounded-xl font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              {isQuerying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Parsel Sorgulanıyor...</span>
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4" />
                  <span>Parseli Haritaya ve Listeye Aktar</span>
                </>
              )}
            </button>
          </form>

          {/* Error Message */}
          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-300 text-xs font-semibold flex items-start gap-2 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
              <div className="flex-1">{errorMessage}</div>
            </div>
          )}
        </div>
      </div>

      {/* Searchable Selection Sheet / Modal (İl / İlçe / Mahalle) */}
      {pickerConfig && (
        <div
          className="fixed inset-0 z-[1200] bg-slate-900/55 backdrop-blur-[1px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setActivePicker(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[82vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            </div>

            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                {pickerConfig.title}
              </h3>
              <button
                type="button"
                onClick={() => setActivePicker(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Listede ara..."
                  className="w-full min-h-[42px] pl-9 pr-9 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-blue-600"
                />
                {pickerSearch && (
                  <button
                    type="button"
                    onClick={() => setPickerSearch('')}
                    className="min-w-[36px] min-h-[36px] absolute right-1 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center cursor-pointer"
                    aria-label="Temizle"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPickerItems.length === 0 ? (
                <div className="py-10 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  Eşleşen kayıt bulunamadı.
                </div>
              ) : (
                filteredPickerItems.map((item) => {
                  const isSelected = pickerConfig.selectedId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => pickerConfig.onSelect(item)}
                      className={`w-full min-h-[46px] px-5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200 font-medium'
                      }`}
                    >
                      <span className="text-xs truncate">{item.text}</span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
