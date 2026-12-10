import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminDashboard } from './components/AdminDashboard';
import { BagDrawer } from './components/BagDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PostersView } from './components/PostersView';
import { PrintingStudioView } from './components/PrintingStudioView';
import { SearchModal } from './components/SearchModal';
import {
  InquiryModal,
  OrdersModal,
  PhotoInspectorModal,
  PolicyModal,
} from './components/StudioModals';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  FILAMENT_COLORS,
  INITIAL_POSTERS,
  PRESET_MODELS,
  SIZE_SPECS,
} from './data/catalog';
import {
  adminSetCatalogOverride,
  adminUpdateInquiry,
  adminUpdateOrderStatus,
  cancelOwnOrder,
  createInquiryDoc,
  createOrderDoc,
  createQuoteDoc,
  deleteQuoteDoc,
  subscribeAllInquiriesAdmin,
  subscribeAllOrdersAdmin,
  subscribeAllQuotesAdmin,
  subscribeCatalogOverrides,
  subscribeUserInquiries,
  subscribeUserOrders,
  subscribeUserQuotes,
} from './services/studioDb';
import type {
  BagItem,
  CatalogOverrideRecord,
  CustomModelState,
  FileUnit,
  InquiryStatus,
  MaterialKey,
  OrderStatus,
  PageView,
  PartStrength,
  PaymentMethod,
  PaymentStatus,
  PolicyKey,
  PosterProduct,
  PosterSize,
  PresetModelKey,
  PrintSmoothness,
  SavedQuoteRecord,
  ShippingRegion,
  StudioInquiryRecord,
  StudioOrderRecord,
  ViewMode3D,
} from './types/studio';
import { parseCadFile } from './utils/meshParsers';
import { getPosterArtUrl } from './utils/posterArtwork';
import { calculate3DQuote, getPosterPrice } from './utils/pricing';
import { readStorageList, STORAGE_KEYS, writeStorageList } from './utils/storage';
import { renderStudioThumbnails } from './utils/threeStudio';

function StudioShell() {
  const { user, authReady, isAdmin, signingIn, authError, signInWithGoogle, signOutUser, clearAuthError } =
    useAuth();

  const [activePage, setActivePage] = useState<PageView>('3d-printing');
  const [toast, setToast] = useState<string | null>(null);

  // 3D Studio Workbench State
  const [activeModelKey, setActiveModelKey] = useState<PresetModelKey>('tsuba');
  const [customModel, setCustomModel] = useState<CustomModelState | null>(null);
  const [uploadPending, setUploadPending] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileUnit, setFileUnit] = useState<FileUnit>('mm');
  const [partScalePct, setPartScalePct] = useState(100);
  const [viewMode, setViewMode] = useState<ViewMode3D>('solid');
  const [autoRotate, setAutoRotate] = useState(true);
  const [materialType, setMaterialType] = useState<MaterialKey>('pla');
  const [filamentColor, setFilamentColor] = useState(FILAMENT_COLORS[0].hex);
  const [filamentName, setFilamentName] = useState(FILAMENT_COLORS[0].name);
  const [printSmoothness, setPrintSmoothness] = useState<PrintSmoothness>('standard');
  const [partStrength, setPartStrength] = useState<PartStrength>('standard');
  const [quantity, setQuantity] = useState(1);
  const [shippingRegion, setShippingRegion] = useState<ShippingRegion>('mp');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');

  // Posters Catalog State
  const [posters, setPosters] = useState<PosterProduct[]>(() =>
    INITIAL_POSTERS.map((p) => ({ ...p })),
  );
  const [posterArtMap, setPosterArtMap] = useState<Record<string, string>>({});
  const [thumbnails, setThumbnails] = useState<Record<PresetModelKey, string>>({
    tsuba: '',
    drone: '',
    enclosure: '',
    organizer: '',
    stand: '',
  });
  const [catalogOverrides, setCatalogOverrides] = useState<Record<string, CatalogOverrideRecord>>(
    {},
  );

  // Commerce & Persistence State
  const [bag, setBag] = useState<BagItem[]>(() => readStorageList<BagItem>(STORAGE_KEYS.bag));
  const [orders, setOrders] = useState<StudioOrderRecord[]>([]);
  const [quotes, setQuotes] = useState<SavedQuoteRecord[]>([]);
  const [inquiries, setInquiries] = useState<StudioInquiryRecord[]>([]);

  // Modals / Drawers State
  const [searchOpen, setSearchOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [policyKey, setPolicyKey] = useState<PolicyKey | null>(null);
  const [inspectPosterId, setInspectPosterId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Persist shopping bag locally
  useEffect(() => {
    writeStorageList(STORAGE_KEYS.bag, bag);
  }, [bag]);

  // Generate procedural poster art & 3D showcase renders after initial paint
  useEffect(() => {
    const id = window.setTimeout(() => {
      const art: Record<string, string> = {};
      for (const p of INITIAL_POSTERS) {
        art[p.id] = getPosterArtUrl(p);
      }
      setPosterArtMap(art);
      setThumbnails(renderStudioThumbnails());
    }, 30);
    return () => window.clearTimeout(id);
  }, []);

  // Subscribe to public catalog stock overrides
  useEffect(() => {
    const unsub = subscribeCatalogOverrides(setCatalogOverrides);
    return () => unsub();
  }, []);

  // Subscribe to Firestore when signed in, or load local guest history when signed out
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setOrders(readStorageList<StudioOrderRecord>(STORAGE_KEYS.orders));
      setQuotes(readStorageList<SavedQuoteRecord>(STORAGE_KEYS.quotes));
      setInquiries(readStorageList<StudioInquiryRecord>(STORAGE_KEYS.inquiries));
      return;
    }

    const unsubOrders = isAdmin
      ? subscribeAllOrdersAdmin(setOrders)
      : subscribeUserOrders(user.uid, setOrders);
    const unsubQuotes = isAdmin
      ? subscribeAllQuotesAdmin(setQuotes)
      : subscribeUserQuotes(user.uid, setQuotes);
    const unsubInquiries = isAdmin
      ? subscribeAllInquiriesAdmin(setInquiries)
      : subscribeUserInquiries(user.uid, setInquiries);

    return () => {
      unsubOrders();
      unsubQuotes();
      unsubInquiries();
    };
  }, [authReady, user, isAdmin]);

  // If non-admin somehow landed on admin view, bounce back cleanly
  useEffect(() => {
    if (activePage === 'admin' && !isAdmin) {
      setActivePage('3d-printing');
    }
  }, [activePage, isAdmin]);

  const quote = useMemo(
    () =>
      calculate3DQuote({
        activeModelKey,
        customModel,
        fileUnit,
        partScalePct,
        materialType,
        printSmoothness,
        partStrength,
        quantity,
        shippingRegion,
      }),
    [
      activeModelKey,
      customModel,
      fileUnit,
      partScalePct,
      materialType,
      printSmoothness,
      partStrength,
      quantity,
      shippingRegion,
    ],
  );

  // 3D Studio Handlers
  const handleSelectPreset = (key: PresetModelKey) => {
    setActiveModelKey(key);
    setCustomModel(null);
    setUploadError(null);
    setFileUnit('mm');
    setPartScalePct(100);
  };

  const handleUploadFile = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) {
      setUploadError('File exceeds 25 MB limit. Please export a lighter mesh.');
      return;
    }
    setUploadPending(true);
    setUploadError(null);
    try {
      const metrics = await parseCadFile(file);
      setCustomModel({
        fileName: file.name,
        rawDimensions: metrics.size,
        rawVolumeCm3: metrics.volumeCm3,
        rawAreaCm2: metrics.areaCm2,
        triangleCount: metrics.triangleCount,
        positions: metrics.positions,
        watertight: metrics.watertight,
        nonManifoldEdges: metrics.nonManifoldEdges,
        boundaryEdges: metrics.boundaryEdges,
        isManualBox: false,
      });
      setFileUnit('mm');
      setPartScalePct(100);
      showToast(`Loaded ${file.name} (${metrics.triangleCount.toLocaleString('en-IN')} tris)`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to parse 3D file.');
    } finally {
      setUploadPending(false);
    }
  };

  const handleApplyManualBox = (x: number, y: number, z: number) => {
    const volCm3 = (x * y * z) / 1000;
    const areaCm2 = (2 * (x * y + y * z + z * x)) / 100;
    setCustomModel({
      fileName: `Custom_Box_${x}x${y}x${z}mm.stl`,
      rawDimensions: { x, y, z },
      rawVolumeCm3: volCm3,
      rawAreaCm2: areaCm2,
      triangleCount: 12,
      positions: null,
      watertight: true,
      nonManifoldEdges: 0,
      boundaryEdges: 0,
      isManualBox: true,
    });
    setFileUnit('mm');
    setPartScalePct(100);
    setUploadError(null);
    showToast(`Applied custom dimensions ${x} × ${y} × ${z} mm`);
  };

  const handleAddPrintToBag = () => {
    if (!quote.fits) return;
    const key = `3d_${quote.fileName}_${materialType}_${filamentName}_${printSmoothness}_${partStrength}_${partScalePct}_${quantity}`;
    const meta = `${quote.materialLabel} · ${filamentName} · ${quote.dimsText} · Qty ${quantity}`;
    setBag((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          type: '3d',
          title: `3D Print: ${quote.fileName}`,
          meta,
          unitPrice: quote.totalQuoteINR,
          qty: 1,
          printSpec: {
            activeModelKey,
            fileName: quote.fileName,
            fileUnit,
            partScalePct,
            materialType,
            printSmoothness,
            partStrength,
            quantity,
            isCustom: Boolean(customModel),
            ...(customModel
              ? {
                  rawDimensions: customModel.rawDimensions,
                  rawVolumeCm3: customModel.rawVolumeCm3,
                  rawAreaCm2: customModel.rawAreaCm2,
                  triangleCount: customModel.triangleCount,
                }
              : {}),
          },
        },
      ];
    });
    setBagOpen(true);
    showToast('Added custom 3D print quote to bag');
  };

  const handleSaveQuote = async () => {
    if (!quote.fits) return;
    const baseRecord: Omit<SavedQuoteRecord, 'id' | 'userId' | 'createdAt' | 'createdAtMs'> = {
      quoteNumber: `QT-${Date.now().toString().slice(-5)}`,
      fileName: quote.fileName,
      material: quote.materialLabel,
      materialType,
      filamentName,
      filamentColor,
      dimsText: quote.dimsText,
      quantity,
      totalQuoteINR: quote.totalQuoteINR,
      modelKey: activeModelKey,
      printSmoothness,
      partStrength,
      fileUnit,
      partScalePct,
      ...(customModel?.isManualBox ? { manualBoxDims: customModel.rawDimensions } : {}),
    };

    if (user) {
      await createQuoteDoc(user.uid, baseRecord);
      showToast('Quote saved to your cloud account');
    } else {
      const localRecord: SavedQuoteRecord = {
        ...baseRecord,
        id: `qt_${Date.now()}`,
        createdAt: new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
      const next = [localRecord, ...quotes].slice(0, 30);
      setQuotes(next);
      writeStorageList(STORAGE_KEYS.quotes, next);
      showToast('Quote saved locally (sign in to cloud sync)');
    }
  };

  const handleLoadQuoteIntoStudio = (qt: SavedQuoteRecord) => {
    setActivePage('3d-printing');
    setMaterialType(qt.materialType);
    setFilamentColor(qt.filamentColor);
    setFilamentName(qt.filamentName);
    setPrintSmoothness(qt.printSmoothness);
    setPartStrength(qt.partStrength);
    setFileUnit(qt.fileUnit);
    setPartScalePct(qt.partScalePct);
    setQuantity(qt.quantity);
    if (qt.manualBoxDims) {
      handleApplyManualBox(qt.manualBoxDims.x, qt.manualBoxDims.y, qt.manualBoxDims.z);
    } else {
      setActiveModelKey(qt.modelKey in PRESET_MODELS ? qt.modelKey : 'tsuba');
      setCustomModel(null);
    }
    showToast(`Loaded quote ${qt.fileName} into 3D Studio`);
  };

  const handleDeleteQuote = async (quoteId: string) => {
    if (user) {
      await deleteQuoteDoc(quoteId);
    } else {
      const next = quotes.filter((q) => q.id !== quoteId);
      setQuotes(next);
      writeStorageList(STORAGE_KEYS.quotes, next);
    }
    showToast('Saved quote removed');
  };

  // Posters Handlers
  const handleSelectCardSize = (posterId: string, size: PosterSize) => {
    setPosters((prev) => prev.map((p) => (p.id === posterId ? { ...p, selectedSize: size } : p)));
  };

  const handleSelectCardFrame = (posterId: string, withFrame: boolean) => {
    setPosters((prev) => prev.map((p) => (p.id === posterId ? { ...p, withFrame } : p)));
  };

  const handleSetAllSize = (size: PosterSize) => {
    setPosters((prev) => prev.map((p) => ({ ...p, selectedSize: size })));
    showToast(`All posters set to ${size}`);
  };

  const handleSetAllFrame = (withFrame: boolean) => {
    setPosters((prev) => prev.map((p) => ({ ...p, withFrame })));
  };

  const handleAddPosterToBag = (posterId: string) => {
    const poster = posters.find((p) => p.id === posterId);
    if (!poster) return;
    if (catalogOverrides[posterId]?.inStock === false) return;
    const spec = SIZE_SPECS[poster.selectedSize] || SIZE_SPECS.A3;
    const price = getPosterPrice(poster.selectedSize, poster.withFrame);
    const key = `poster_${poster.id}_${poster.selectedSize}_${poster.withFrame ? 'framed' : 'print'}`;
    const meta = `${spec.label} (${spec.dims}) · ${poster.withFrame ? 'With black frame' : 'Print only'}`;

    setBag((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          type: 'poster',
          title: poster.title,
          meta,
          unitPrice: price,
          qty: 1,
          posterId: poster.id,
          posterSpec: {
            posterId: poster.id,
            size: poster.selectedSize,
            withFrame: poster.withFrame,
          },
        },
      ];
    });
    showToast(`Added ${poster.title} to bag`);
  };

  // Bag & Order Handlers
  const handleUpdateBagQty = (key: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0),
    );
  };

  const handleRemoveBagItem = (key: string) => {
    setBag((prev) => prev.filter((item) => item.key !== key));
  };

  const handleCompleteOrder = async (params: {
    customerName: string;
    customerPhone: string;
    region: ShippingRegion;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    paymentRef: string;
    subtotal: number;
    shippingCost: number;
    totalPayable: number;
  }): Promise<string> => {
    const orderNumber = `PP-${Date.now().toString().slice(-6)}`;
    const items = bag.map((b) => ({
      title: b.title,
      meta: b.meta,
      qty: b.qty,
      unitPrice: b.unitPrice,
    }));

    if (user) {
      await createOrderDoc(user.uid, {
        orderNumber,
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        region: params.region,
        paymentMethod: params.paymentMethod,
        paymentStatus: params.paymentStatus,
        paymentRef: params.paymentRef,
        status: 'pending',
        items,
        subtotal: params.subtotal,
        shippingCost: params.shippingCost,
        totalPayable: params.totalPayable,
      });
    } else {
      const localOrder: StudioOrderRecord = {
        id: `ord_${Date.now()}`,
        orderNumber,
        createdAt: new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        customerName: params.customerName,
        customerPhone: params.customerPhone,
        region: params.region,
        paymentMethod: params.paymentMethod,
        paymentStatus: params.paymentStatus,
        paymentRef: params.paymentRef,
        status: 'pending',
        items,
        subtotal: params.subtotal,
        shippingCost: params.shippingCost,
        totalPayable: params.totalPayable,
      };
      const next = [localOrder, ...orders].slice(0, 50);
      setOrders(next);
      writeStorageList(STORAGE_KEYS.orders, next);
    }

    setBag([]);
    showToast(`Order ${orderNumber} confirmed`);
    return orderNumber;
  };

  const handleCancelOrder = async (orderId: string) => {
    if (user) {
      await cancelOwnOrder(orderId);
    } else {
      const next = orders.map((o) => (o.id === orderId ? { ...o, status: 'cancelled' as const } : o));
      setOrders(next);
      writeStorageList(STORAGE_KEYS.orders, next);
    }
    showToast('Order cancelled');
  };

  const handleSubmitInquiry = async (payload: {
    name: string;
    contact: string;
    topic: string;
    message: string;
  }) => {
    if (user) {
      await createInquiryDoc(user.uid, payload);
    } else {
      const localInq: StudioInquiryRecord = {
        id: `inq_${Date.now()}`,
        inquiryNumber: `INQ-${Date.now().toString().slice(-5)}`,
        createdAt: new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        name: payload.name,
        contact: payload.contact,
        topic: payload.topic,
        message: payload.message,
        status: 'open',
        adminNotes: '',
      };
      const next = [localInq, ...inquiries].slice(0, 50);
      setInquiries(next);
      writeStorageList(STORAGE_KEYS.inquiries, next);
    }
    showToast('Studio inquiry submitted');
  };

  // Admin Handlers
  const handleAdminUpdateOrder = async (
    orderId: string,
    status: OrderStatus,
    paymentStatus?: PaymentStatus,
  ) => {
    await adminUpdateOrderStatus(orderId, status, paymentStatus);
    showToast(`Order updated to ${status}`);
  };

  const handleAdminUpdateInquiry = async (
    inquiryId: string,
    status: InquiryStatus,
    notes: string,
  ) => {
    await adminUpdateInquiry(inquiryId, status, notes);
    showToast('Inquiry updated');
  };

  const handleAdminToggleStock = async (posterId: string, inStock: boolean, featured: boolean) => {
    await adminSetCatalogOverride(posterId, inStock, featured);
    showToast(inStock ? 'Poster restocked' : 'Poster marked out of stock');
  };

  const bagCount = bag.reduce((sum, item) => sum + item.qty, 0);
  const inspectedPoster = inspectPosterId
    ? posters.find((p) => p.id === inspectPosterId) || null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#18181B]">
      <Header
        activePage={activePage}
        bagCount={bagCount}
        ordersCount={orders.length}
        user={user}
        isAdmin={isAdmin}
        signingIn={signingIn}
        onSelectPage={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
        onOpenBag={() => setBagOpen(true)}
        onSignIn={() => void signInWithGoogle()}
        onSignOut={() => void signOutUser()}
      />

      {authError && (
        <div
          role="alert"
          className="bg-[#FAF7F6] border-b border-[#EAEAE6] px-4 py-2.5 text-center text-xs text-[#C83E2B] flex items-center justify-center gap-3"
        >
          <span>{authError}</span>
          <button
            type="button"
            onClick={clearAuthError}
            className="font-semibold underline text-[#18181B]"
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activePage === '3d-printing' && (
            <motion.div
              key="3d-printing"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <PrintingStudioView
                activeModelKey={activeModelKey}
                customModel={customModel}
                uploadPending={uploadPending}
                uploadError={uploadError}
                fileUnit={fileUnit}
                partScalePct={partScalePct}
                viewMode={viewMode}
                autoRotate={autoRotate}
                materialType={materialType}
                filamentColor={filamentColor}
                filamentName={filamentName}
                printSmoothness={printSmoothness}
                partStrength={partStrength}
                quantity={quantity}
                shippingRegion={shippingRegion}
                quote={quote}
                thumbnails={thumbnails}
                posters={posters}
                posterArtMap={posterArtMap}
                onSelectPreset={handleSelectPreset}
                onUploadFile={handleUploadFile}
                onApplyManualBox={handleApplyManualBox}
                onSetFileUnit={setFileUnit}
                onSetPartScale={(pct) => setPartScalePct(Math.max(25, Math.min(300, pct)))}
                onSetViewMode={setViewMode}
                onToggleAutoRotate={() => setAutoRotate((prev) => !prev)}
                onSetMaterial={setMaterialType}
                onSelectFilament={(hex, name) => {
                  setFilamentColor(hex);
                  setFilamentName(name);
                }}
                onSetSmoothness={setPrintSmoothness}
                onSetStrength={setPartStrength}
                onSetShippingRegion={setShippingRegion}
                onSetQuantity={(qty) => setQuantity(Math.max(1, Math.min(100, qty)))}
                onAddPrintToBag={handleAddPrintToBag}
                onSaveQuote={() => void handleSaveQuote()}
                onExplorePosters={() => {
                  setActivePage('posters');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onInspectPoster={(id) => setInspectPosterId(id)}
              />
            </motion.div>
          )}

          {activePage === 'posters' && (
            <motion.div
              key="posters"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <PostersView
                posters={posters}
                posterArtMap={posterArtMap}
                catalogOverrides={catalogOverrides}
                onSelectCardSize={handleSelectCardSize}
                onSelectCardFrame={handleSelectCardFrame}
                onSetAllSize={handleSetAllSize}
                onSetAllFrame={handleSetAllFrame}
                onAddToBag={handleAddPosterToBag}
                onInspectPoster={(id) => setInspectPosterId(id)}
              />
            </motion.div>
          )}

          {activePage === 'admin' && isAdmin && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <AdminDashboard
                orders={orders}
                quotes={quotes}
                inquiries={inquiries}
                posters={posters}
                catalogOverrides={catalogOverrides}
                onUpdateOrder={handleAdminUpdateOrder}
                onUpdateInquiry={handleAdminUpdateInquiry}
                onTogglePosterStock={handleAdminToggleStock}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer
        onSelectPage={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenPolicy={(key) => setPolicyKey(key)}
        onOpenInquiry={() => setInquiryOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
      />

      <BagDrawer
        open={bagOpen}
        bag={bag}
        shippingRegion={shippingRegion}
        paymentMethod={paymentMethod}
        user={user}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateBagQty}
        onRemoveItem={handleRemoveBagItem}
        onSetShippingRegion={setShippingRegion}
        onSetPaymentMethod={setPaymentMethod}
        onSignIn={signInWithGoogle}
        onCompleteOrder={handleCompleteOrder}
      />

      <SearchModal
        open={searchOpen}
        posters={posters}
        posterArtMap={posterArtMap}
        onClose={() => setSearchOpen(false)}
        onSelectPreset={(key) => {
          handleSelectPreset(key);
          setActivePage('3d-printing');
          window.setTimeout(() => {
            document.getElementById('cad-workbench-section')?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }, 80);
        }}
        onSelectMaterial={(mat) => {
          setMaterialType(mat);
          setActivePage('3d-printing');
          window.setTimeout(() => {
            document.getElementById('cad-workbench-section')?.scrollIntoView({
              behavior: 'smooth',
              block: 'start',
            });
          }, 80);
        }}
        onSelectPoster={(posterId) => {
          setActivePage('posters');
          setInspectPosterId(posterId);
        }}
      />

      <PhotoInspectorModal
        poster={inspectedPoster}
        artUrl={inspectedPoster ? posterArtMap[inspectedPoster.id] || '' : ''}
        onClose={() => setInspectPosterId(null)}
        onSelectSize={handleSelectCardSize}
        onSelectFrame={handleSelectCardFrame}
        onAddToBag={handleAddPosterToBag}
      />

      <OrdersModal
        open={ordersOpen}
        orders={orders}
        quotes={quotes}
        inquiries={inquiries}
        user={user}
        onClose={() => setOrdersOpen(false)}
        onSignIn={() => void signInWithGoogle()}
        onLoadQuote={handleLoadQuoteIntoStudio}
        onDeleteQuote={(id) => void handleDeleteQuote(id)}
        onCancelOrder={(id) => void handleCancelOrder(id)}
      />

      <InquiryModal
        open={inquiryOpen}
        user={user}
        onClose={() => setInquiryOpen(false)}
        onSubmitInquiry={handleSubmitInquiry}
      />

      <PolicyModal policyKey={policyKey} onClose={() => setPolicyKey(null)} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#18181B] text-white border border-[#32323B] px-4 py-2.5 text-xs font-semibold shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <StudioShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
