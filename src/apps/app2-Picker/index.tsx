import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionIcon,
  Box,
  Button,
  Center,
  Checkbox,
  Drawer,
  Group,
  Loader,
  Modal,
  Paper,
  Stack,
  Tabs,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconArrowBackUp,
  IconBrandWhatsapp,
  IconCamera,
  IconChecklist,
  IconChevronsRight,
  IconClock,
  IconHistory,
  IconLogout,
  IconMenu2,
  IconPhoto,
  IconSearch,
  IconTruck,
  IconX,
} from '@tabler/icons-react';
import { Header } from '../../core/ui/Header';
import { useAuth } from '../../core/context/AuthContext';
import {
  completeHandoverOrder,
  compressImageToDataUrl,
  fetchPickerOrders,
  revertPickerOrder,
  updatePickerOrderStatus,
  type PickerOrder,
  type PickerOrdersResponse,
} from './api';

type PickerRoute =
  | { view: 'pending' }
  | { view: 'goods-ready' }
  | { view: 'complete' }
  | { view: 'detail'; docNumber: string };

const ZONES = ['All', 'North', 'North-East', 'East', 'West', 'Central', 'South'];
const READY_FILTERS = ['All', 'Ready to Delivery', 'Out for Delivery'];

function parsePickerHash(): PickerRoute {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith('/picker/detail/')) {
    return { view: 'detail', docNumber: decodeURIComponent(hash.replace('/picker/detail/', '')) };
  }
  if (hash === '/picker/goods-ready') return { view: 'goods-ready' };
  if (hash === '/picker/complete') return { view: 'complete' };
  return { view: 'pending' };
}

function formatDMY(ts: number | null | undefined): string {
  if (!ts) return '-';
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return '-';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatHM(ts: number | null | undefined): string {
  if (!ts) return '';
  const d = new Date(Number(ts));
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function getRelativeTime(ts: number | null | undefined): string {
  if (!ts) return '';
  const diffMs = Date.now() - Number(ts);
  if (Number.isNaN(diffMs) || diffMs < 0) return 'just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

const SlideToConfirmButton: React.FC<{
  label: string;
  disabled?: boolean;
  loading?: boolean;
  onConfirm: () => void;
}> = ({ label, disabled = false, loading = false, onConfirm }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragPct, setDragPct] = useState(0);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track || disabled || loading) return;
    const rect = track.getBoundingClientRect();
    const thumbSize = 42;
    const maxTravel = Math.max(1, rect.width - thumbSize - 8);
    const offset = Math.min(maxTravel, Math.max(0, clientX - rect.left - thumbSize / 2 - 4));
    setDragPct((offset / maxTravel) * 100);
  };

  const finishDrag = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (dragPct >= 82 && !disabled && !loading) {
      setDragPct(100);
      onConfirm();
    } else {
      setDragPct(0);
    }
  };

  return (
    <Box
      ref={trackRef}
      h={50}
      bg="#166534"
      style={{
        position: 'relative',
        borderRadius: 10,
        overflow: 'hidden',
        userSelect: 'none',
        touchAction: 'none',
        opacity: disabled ? 0.6 : 1,
      }}
      onMouseMove={(e) => {
        if (draggingRef.current) updateFromClientX(e.clientX);
      }}
      onMouseUp={finishDrag}
      onMouseLeave={finishDrag}
      onTouchMove={(e) => {
        if (draggingRef.current && e.touches[0]) {
          updateFromClientX(e.touches[0].clientX);
        }
      }}
      onTouchEnd={finishDrag}
    >
      <Center h="100%" px={52} style={{ pointerEvents: 'none' }}>
        <Text size="xs" fw={700} c="white">
          {loading ? 'Submitting...' : label}
        </Text>
      </Center>

      <Center
        w={42}
        h={42}
        bg="white"
        style={{
          position: 'absolute',
          top: 4,
          left: `calc(4px + ${(dragPct / 100) * 1} * (100% - 50px))`,
          borderRadius: 8,
          cursor: disabled || loading ? 'not-allowed' : 'grab',
          transition: draggingRef.current ? 'none' : 'left 180ms ease',
          boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
        }}
        onMouseDown={(e) => {
          if (disabled || loading) return;
          draggingRef.current = true;
          updateFromClientX(e.clientX);
        }}
        onTouchStart={(e) => {
          if (disabled || loading) return;
          draggingRef.current = true;
          if (e.touches[0]) updateFromClientX(e.touches[0].clientX);
        }}
      >
        {loading ? (
          <Loader size="xs" color="hsgGreen" />
        ) : (
          <IconChevronsRight size={20} color="#166534" />
        )}
      </Center>
    </Box>
  );
};

export const App2Picker: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { currentUser } = useAuth();
  const actorName = currentUser?.name || 'Picker';

  const [route, setRoute] = useState<PickerRoute>(() => parsePickerHash());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [subTab, setSubTab] = useState('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [checkedSkus, setCheckedSkus] = useState<Record<string, boolean>>({});

  // Picking Proof Photos (Min 1, Max 4)
  const [pickProofUrls, setPickProofUrls] = useState<string[]>([]);
  const pickFileRef = useRef<HTMLInputElement>(null);

  // Handover Modal (Self Pickup / Outsource Delivery)
  const [handoverOrder, setHandoverOrder] = useState<PickerOrder | null>(null);
  const [handoverProofUrl, setHandoverProofUrl] = useState('');
  const handoverFileRef = useRef<HTMLInputElement>(null);

  // Revert Confirmation, WhatsApp Share Prep & Logs / Lightbox Modals
  const [revertOrderTarget, setRevertOrderTarget] = useState<PickerOrder | null>(null);
  const [logsOrder, setLogsOrder] = useState<PickerOrder | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxMark, setLightboxMark] = useState<string | null>(null);
  const [waShareData, setWaShareData] = useState<{
    order: PickerOrder;
    photoUrls: string[];
    shareText: string;
    preparedFiles: File[];
    preparingFiles: boolean;
  } | null>(null);
  const [waSharing, setWaSharing] = useState(false);

  const [data, setData] = useState<PickerOrdersResponse>({
    pending: [],
    goods_ready: [],
    complete: [],
  });

  const navigate = useCallback((next: PickerRoute) => {
    const targetHash =
      next.view === 'detail'
        ? `#/picker/detail/${encodeURIComponent(next.docNumber)}`
        : next.view === 'goods-ready'
          ? '#/picker/goods-ready'
          : next.view === 'complete'
            ? '#/picker/complete'
            : '#/picker/pending';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(next);
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parsePickerHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchPickerOrders();
      setData(res);
    } catch (err) {
      notifications.show({
        color: 'red',
        title: 'Load Failed',
        message: err instanceof Error ? err.message : 'Failed to load orders',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
    const onRefresh = () => void loadOrders();
    window.addEventListener('app-refresh', onRefresh);
    return () => window.removeEventListener('app-refresh', onRefresh);
  }, [loadOrders]);

  // If there are no pending orders after load, auto-switch from Pending to Goods Ready
  useEffect(() => {
    if (!loading && route.view === 'pending' && data.pending.length === 0) {
      setSubTab('All');
      navigate({ view: 'goods-ready' });
    }
  }, [loading, route.view, data.pending.length, navigate]);

  const allOrders = useMemo(
    () => [...data.pending, ...data.goods_ready, ...data.complete],
    [data]
  );

  const detailOrder: PickerOrder | undefined = useMemo(() => {
    if (route.view !== 'detail') return undefined;
    return allOrders.find((o) => o.doc_number === route.docNumber);
  }, [route, allOrders]);

  const visibleList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const source =
      route.view === 'goods-ready'
        ? data.goods_ready
        : route.view === 'complete'
          ? data.complete
          : data.pending;

    return source.filter((ord) => {
      if (route.view === 'pending' && subTab !== 'All' && ord.zone !== subTab) {
        return false;
      }
      if (
        route.view === 'goods-ready' &&
        subTab !== 'All' &&
        ord.fulfillment_status !== subTab
      ) {
        return false;
      }
      if (!q) return true;
      return (
        ord.po_number.toLowerCase().includes(q) ||
        ord.do_number.toLowerCase().includes(q) ||
        ord.chain_name.toLowerCase().includes(q) ||
        ord.location_name.toLowerCase().includes(q) ||
        ord.mark.toLowerCase().includes(q)
      );
    });
  }, [route.view, data, subTab, searchQuery]);

  const completeGroups = useMemo(() => {
    if (route.view !== 'complete') return [];
    const groups = new Map<string, PickerOrder[]>();
    for (const o of visibleList) {
      const dateStr = formatDMY(o.delivered_at || o.updated_at);
      const list = groups.get(dateStr) || [];
      list.push(o);
      groups.set(dateStr, list);
    }
    return Array.from(groups.entries());
  }, [route.view, visibleList]);

  const handlePickPhotosSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    const remaining = Math.max(0, 4 - pickProofUrls.length);
    if (remaining === 0) {
      notifications.show({
        color: 'orange',
        title: 'Maximum 4 Photos',
        message: 'You can upload up to 4 picking proof photos.',
      });
      return;
    }
    try {
      const compressed: string[] = [];
      for (const file of files.slice(0, remaining)) {
        compressed.push(await compressImageToDataUrl(file));
      }
      setPickProofUrls((prev) => [...prev, ...compressed].slice(0, 4));
    } catch {
      notifications.show({
        color: 'red',
        title: 'Photo Error',
        message: 'Could not process selected photo(s).',
      });
    }
  };

  const handleHandoverPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setHandoverProofUrl(compressed);
    } catch {
      notifications.show({
        color: 'red',
        title: 'Photo Error',
        message: 'Could not process selected photo.',
      });
    }
  };

  const handleStatusUpdate = async (
    order: PickerOrder,
    nextStatus: 'Ready to Pick' | 'Picking' | 'Ready to Delivery'
  ) => {
    setSubmitting(true);
    try {
      await updatePickerOrderStatus(
        order.doc_number,
        nextStatus,
        actorName,
        nextStatus === 'Ready to Delivery' ? pickProofUrls : undefined
      );
      notifications.show({
        color: nextStatus === 'Ready to Pick' ? 'gray' : 'green',
        title:
          nextStatus === 'Picking'
            ? 'Picking Started'
            : nextStatus === 'Ready to Pick'
              ? 'Picking Cancelled'
              : 'Goods Ready',
        message:
          nextStatus === 'Picking'
            ? `Started picking ${order.do_number}`
            : nextStatus === 'Ready to Pick'
              ? `Cancelled picking for ${order.do_number}`
              : `${order.do_number} marked Ready to Delivery`,
      });
      if (nextStatus === 'Ready to Pick') {
        setCheckedSkus({});
        setPickProofUrls([]);
      }
      const submittedPhotos = nextStatus === 'Ready to Delivery' ? [...pickProofUrls] : [];
      await loadOrders();
      if (nextStatus === 'Ready to Delivery') {
        setPickProofUrls([]);
        openWhatsAppPrep(order, submittedPhotos, 'Goods Ready');
        navigate({ view: 'pending' });
      }
    } catch (err) {
      notifications.show({
        color: 'red',
        title: 'Update Failed',
        message: err instanceof Error ? err.message : 'Could not update status',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevertConfirm = async () => {
    if (!revertOrderTarget) return;
    setSubmitting(true);
    try {
      await revertPickerOrder(revertOrderTarget.doc_number, actorName);
      notifications.show({
        color: 'green',
        title: 'Order Reverted',
        message: `${revertOrderTarget.do_number} moved back to Pending.`,
      });
      setRevertOrderTarget(null);
      await loadOrders();
    } catch (err) {
      notifications.show({
        color: 'red',
        title: 'Revert Failed',
        message: err instanceof Error ? err.message : 'Could not revert order',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleHandoverConfirm = async () => {
    if (!handoverOrder) return;
    setSubmitting(true);
    try {
      await completeHandoverOrder(handoverOrder.doc_number, actorName, handoverProofUrl);
      notifications.show({
        color: 'green',
        title: 'Handover Completed',
        message: `${handoverOrder.do_number} marked Delivered.`,
      });
      setHandoverOrder(null);
      setHandoverProofUrl('');
      await loadOrders();
    } catch (err) {
      notifications.show({
        color: 'red',
        title: 'Handover Failed',
        message: err instanceof Error ? err.message : 'Could not complete handover',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const buildPickerShareText = (ord: PickerOrder, statusRemarkOverride?: string) => {
    const now = Date.now();
    const ts = ord.delivered_at || ord.updated_at || now;
    const formattedDT = `${formatDMY(ts)} ${formatHM(ts)}`;
    const isDelivered = ord.fulfillment_status === 'Delivered';
    const statusHeader = isDelivered ? 'Goods Delivered' : 'Goods Ready to Deliver';
    const statusRemark =
      statusRemarkOverride || (isDelivered ? 'Handover Completed' : 'Goods Ready');
    const markLabel = (ord.mark || 'A').trim();
    const deliverTo = `${ord.chain_name} - ${ord.location_name || '-'}`;
    const itemsListText =
      ord.items && ord.items.length > 0
        ? `\n\n*SKU*........*QTY*\n` +
          ord.items.map((it) => `${it.sku || 'NO SKU'}........${it.qty}`).join('\n')
        : '';
    return `\`${statusHeader}\`\n*${markLabel} - ${ord.do_number}*\n${deliverTo}\n${formattedDT}\n${statusRemark}${itemsListText}`;
  };

  const openWhatsAppPrep = (
    ord: PickerOrder,
    overridePhotos?: string[],
    statusRemarkOverride?: string
  ) => {
    const logPhotos = (ord.logs || []).map((l) => l.photoUrl).filter((u): u is string => Boolean(u));
    const photos =
      overridePhotos && overridePhotos.length > 0
        ? overridePhotos
        : ord.supporting_images && ord.supporting_images.length > 0
          ? ord.supporting_images
          : logPhotos;
    const uniquePhotos = Array.from(new Set(photos)).slice(0, 4);
    const shareText = buildPickerShareText(ord, statusRemarkOverride);
    const targetDoc = ord.do_number;

    setWaShareData({
      order: ord,
      photoUrls: uniquePhotos,
      shareText,
      preparedFiles: [],
      preparingFiles: uniquePhotos.length > 0,
    });

    if (uniquePhotos.length > 0) {
      void (async () => {
        const files: File[] = [];
        for (let i = 0; i < uniquePhotos.length; i++) {
          try {
            const res = await fetch(uniquePhotos[i]);
            if (res.ok) {
              const rawBlob = await res.blob();
              const mimeType =
                rawBlob.type && rawBlob.type.startsWith('image/') ? rawBlob.type : 'image/jpeg';
              const typedBlob =
                rawBlob.type === mimeType ? rawBlob : new Blob([rawBlob], { type: mimeType });
              files.push(
                new File([typedBlob], `${ord.do_number}_proof_${i + 1}.jpg`, {
                  type: mimeType,
                })
              );
            }
          } catch {
            // Skip photo if fetch fails
          }
        }
        setWaShareData((prev) =>
          prev && prev.order.do_number === targetDoc
            ? { ...prev, preparedFiles: files, preparingFiles: false }
            : prev
        );
      })();
    }
  };

  const executeWhatsAppShare = async () => {
    if (!waShareData || waShareData.preparingFiles) return;
    setWaSharing(true);
    try {
      const files = waShareData.preparedFiles;
      const title = `Goods Ready - ${waShareData.order.do_number}`;
      const text = waShareData.shareText;

      if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
        notifications.show({
          color: 'red',
          title: 'Share Failed',
          message: 'Phone native share is unavailable on this browser or connection (requires HTTPS).',
        });
        return;
      }

      if (waShareData.photoUrls.length > 0 && files.length === 0) {
        notifications.show({
          color: 'red',
          title: 'Share Failed',
          message: 'Failed to prepare proof photos for sharing.',
        });
        return;
      }

      try {
        if (files.length > 0) {
          if (navigator.canShare && !navigator.canShare({ files })) {
            notifications.show({
              color: 'red',
              title: 'Share Failed',
              message: 'This browser does not support sharing multiple image files.',
            });
            return;
          }
          await navigator.share({
            files,
            text,
            title,
          });
        } else {
          await navigator.share({ text, title });
        }
        setWaShareData(null);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        notifications.show({
          color: 'red',
          title: 'Share Failed',
          message: err instanceof Error ? err.message : 'Unable to share via phone share sheet.',
        });
      }
    } finally {
      setWaSharing(false);
    }
  };

  // Detail Picking Route
  if (route.view === 'detail') {
    const items = detailOrder?.items || [];
    const allChecked =
      items.length > 0 && items.every((_, idx) => Boolean(checkedSkus[`${route.docNumber}:${idx}`]));
    const hasProofPhoto = pickProofUrls.length >= 1;
    const canSlideConfirm = allChecked && hasProofPhoto;
    const isPendingStage =
      detailOrder?.fulfillment_status === 'Ready to Pick' ||
      detailOrder?.fulfillment_status === 'Picking';
    const isPicking = detailOrder?.fulfillment_status === 'Picking';

    return (
      <Box h="100%" w="100%" bg="#F8FAFC" style={{ display: 'flex', flexDirection: 'column' }}>
        <Header
          title={detailOrder ? detailOrder.do_number : 'Order Detail'}
          showBack
          backLabel={isPicking ? 'Cancel' : 'Back'}
          onBack={() => {
            if (isPicking && detailOrder && !submitting) {
              void handleStatusUpdate(detailOrder, 'Ready to Pick').then(() =>
                navigate({ view: 'pending' })
              );
            } else {
              navigate({ view: 'pending' });
            }
          }}
          onRefresh={loadOrders}
        />

        {!detailOrder ? (
          <Center flex={1} p="xl">
            <Text size="xs" c="dimmed">
              Order not found. Tap refresh.
            </Text>
          </Center>
        ) : (
          <Box flex={1} style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            {/* Order Summary Header */}
            <Box bg="white" px="md" py="sm" style={{ borderBottom: '1px solid #E2E8F0' }}>
              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <Stack gap={3} flex={1} miw={0}>
                  <Text size="sm" fw={700} c="dark">
                    {detailOrder.chain_name}
                  </Text>
                  <Text size="xs" fw={600} c="dark.6">
                    {detailOrder.location_name || '-'}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {detailOrder.delivery_address} {detailOrder.postal_code} ({detailOrder.zone})
                  </Text>
                  <Text size="xs" c="dark.5" mt={4}>
                    {detailOrder.po_number} · Delivery {formatDMY(detailOrder.delivery_date)} ·{' '}
                    {detailOrder.deliver_method}
                  </Text>
                  {detailOrder.fulfillment_type === 'Appointment' && detailOrder.appointment_at && (
                    <Text size="xs" fw={600} c="#166534">
                      Appointment: {formatDMY(detailOrder.appointment_at)}{' '}
                      {formatHM(detailOrder.appointment_at)}
                    </Text>
                  )}
                </Stack>
                {detailOrder.mark && (
                  <Center
                    w={44}
                    h={44}
                    bg="#F0FDF4"
                    style={{
                      borderRadius: 10,
                      border: '1px solid #BBF7D0',
                      flexShrink: 0,
                    }}
                  >
                    <Text size="xl" fw={900} c="#1C2818" lh={1}>
                      {detailOrder.mark}
                    </Text>
                  </Center>
                )}
              </Group>
            </Box>

            {/* Checklist Items */}
            <Stack gap="xs" p="sm" flex={1}>
              {items.map((it, idx) => {
                const key = `${detailOrder.doc_number}:${idx}`;
                const checked = Boolean(checkedSkus[key]);
                const hasSku = Boolean(it.sku.trim());
                const pack = Number(it.packing || 0);
                const ctnText =
                  !hasSku && pack <= 0
                    ? ''
                    : `${
                        Number.isInteger(it.qty / (pack || 1))
                          ? it.qty / (pack || 1)
                          : (it.qty / (pack || 1)).toFixed(2)
                      } CTN`;

                const itemMark = `${detailOrder.mark || 'X'}${idx + 1}`;

                return (
                  <Paper
                    key={key}
                    withBorder
                    radius="md"
                    p="sm"
                    onClick={() => {
                      if (!isPicking) return;
                      setCheckedSkus((p) => ({ ...p, [key]: !p[key] }));
                    }}
                    style={{
                      cursor: isPicking ? 'pointer' : 'default',
                      backgroundColor: isPicking && checked ? '#F0FDF4' : '#FFFFFF',
                      borderColor: isPicking && checked ? '#86EFAC' : '#E2E8F0',
                    }}
                  >
                    <Group align="center" wrap="nowrap" gap="sm">
                      <Box
                        w={58}
                        h={58}
                        bg="#F8FAFC"
                        onClick={(e) => {
                          if (!it.image_url) return;
                          e.stopPropagation();
                          setLightboxUrl(it.image_url);
                          setLightboxMark(itemMark);
                        }}
                        style={{
                          aspectRatio: '1 / 1',
                          position: 'relative',
                          borderRadius: 8,
                          overflow: 'hidden',
                          border: '1px solid #E2E8F0',
                          flexShrink: 0,
                          cursor: it.image_url ? 'zoom-in' : 'inherit',
                        }}
                      >
                        {it.image_url ? (
                          <img
                            src={it.image_url}
                            alt={it.product_name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          <Center h="100%">
                            <IconPhoto size={20} color="#94A3B8" />
                          </Center>
                        )}
                        <Box
                          px={4}
                          py={1}
                          style={{
                            position: 'absolute',
                            right: 2,
                            bottom: 2,
                            backgroundColor: 'rgba(28, 40, 24, 0.84)',
                            borderRadius: 4,
                          }}
                        >
                          <Text size="10px" fw={800} c="white" lh={1}>
                            {itemMark}
                          </Text>
                        </Box>
                      </Box>
                      <Stack gap={2} flex={1} miw={0}>
                        <Text size="xs" fw={700} c="dark">
                          {it.sku || 'NO SKU'}
                        </Text>
                        <Text size="xs" c="dark.6">
                          {it.product_name}
                        </Text>
                        {it.remark && (
                          <Text size="11px" c="orange.8">
                            Remark: {it.remark}
                          </Text>
                        )}
                      </Stack>
                      <Group gap="xs" align="center" wrap="nowrap" style={{ flexShrink: 0 }}>
                        {isPicking && (
                          <Checkbox
                            checked={checked}
                            onChange={() => {}}
                            color="hsgGreen"
                            size="sm"
                            tabIndex={-1}
                          />
                        )}
                        <Stack gap={0} align="flex-end">
                          <Text size="xs" fw={700} c="dark">
                            {it.qty} EA
                          </Text>
                          {ctnText && (
                            <Text size="11px" c="dimmed">
                              {ctnText}
                            </Text>
                          )}
                        </Stack>
                      </Group>
                    </Group>
                  </Paper>
                );
              })}

              {/* Picking Proof Photos Section (Min 1, Max 4) — visible only after Start Picking */}
              {isPicking && (
                <Paper withBorder radius="md" p="sm" bg="white">
                  <Group justify="space-between" align="center">
                    <Stack gap={2}>
                      <Text size="xs" fw={700} c="dark">
                        Picking Proof Photos ({pickProofUrls.length}/4)
                      </Text>
                      <Text size="11px" c="dimmed">
                        Minimum 1 photo, maximum 4 photos before confirming Goods Ready.
                      </Text>
                    </Stack>
                    {pickProofUrls.length < 4 && (
                      <Button
                        size="xs"
                        variant="light"
                        color="hsgGreen"
                        leftSection={<IconCamera size={14} />}
                        onClick={() => pickFileRef.current?.click()}
                      >
                        Add Photo
                      </Button>
                    )}
                    <input
                      ref={pickFileRef}
                      type="file"
                      accept="image/*"
                      multiple
                      capture="environment"
                      style={{ display: 'none' }}
                      onChange={(e) => void handlePickPhotosSelect(e)}
                    />
                  </Group>
                  {pickProofUrls.length > 0 && (
                    <Group gap="xs" mt="xs" wrap="wrap">
                      {pickProofUrls.map((url, pIdx) => (
                        <Box key={pIdx} style={{ position: 'relative', display: 'inline-block' }}>
                          <img
                            src={url}
                            alt={`Picking proof ${pIdx + 1}`}
                            onClick={() => setLightboxUrl(url)}
                            style={{
                              width: 78,
                              height: 78,
                              objectFit: 'cover',
                              borderRadius: 8,
                              border: '1px solid #E2E8F0',
                              cursor: 'pointer',
                              display: 'block',
                            }}
                          />
                          <ActionIcon
                            size="xs"
                            radius="xl"
                            color="red"
                            variant="filled"
                            onClick={() =>
                              setPickProofUrls((prev) => prev.filter((_, i) => i !== pIdx))
                            }
                            aria-label="Remove photo"
                            style={{ position: 'absolute', top: -6, right: -6 }}
                          >
                            <IconX size={10} />
                          </ActionIcon>
                        </Box>
                      ))}
                    </Group>
                  )}
                </Paper>
              )}
            </Stack>

            {/* Bottom Actions */}
            {isPendingStage && detailOrder && (
              <Stack
                gap="xs"
                px="md"
                py="sm"
                bg="white"
                style={{
                  borderTop: '1px solid #E2E8F0',
                }}
              >
                {!isPicking ? (
                  <Button
                    fullWidth
                    size="md"
                    color="hsgGreen"
                    loading={submitting}
                    onClick={() => void handleStatusUpdate(detailOrder, 'Picking')}
                  >
                    Start Picking
                  </Button>
                ) : (
                  <>
                    {canSlideConfirm ? (
                      <SlideToConfirmButton
                        disabled={submitting}
                        loading={submitting}
                        label="Slide to Confirm Goods Ready"
                        onConfirm={() => void handleStatusUpdate(detailOrder, 'Ready to Delivery')}
                      />
                    ) : (
                      <Text size="xs" c="dimmed" ta="center" py={4}>
                        Tick all items &amp; add at least 1 picking proof photo to unlock Confirm Goods Ready
                      </Text>
                    )}
                    <Button
                      fullWidth
                      size="sm"
                      variant="subtle"
                      color="red"
                      loading={submitting}
                      onClick={() => void handleStatusUpdate(detailOrder, 'Ready to Pick')}
                    >
                      Cancel Picking
                    </Button>
                  </>
                )}
              </Stack>
            )}
          </Box>
        )}
        <Box
          bg="white"
          pt={8}
          pb="calc(env(safe-area-inset-bottom, 0px) + 14px)"
          style={{ borderTop: '1px solid #E2E8F0', flexShrink: 0 }}
        >
          <Text size="10px" c="dimmed" ta="center">
            HSG Global Pte Ltd
          </Text>
        </Box>
      </Box>
    );
  }

  const subTabs =
    route.view === 'pending'
      ? ZONES
      : route.view === 'goods-ready'
        ? READY_FILTERS
        : [];

  return (
    <Box h="100%" w="100%" bg="#F8FAFC" style={{ display: 'flex', flexDirection: 'column' }}>
      <Header
        title={
          <button
            type="button"
            onClick={() => {
              if (data.pending.length > 0) {
                setSubTab('All');
                navigate({ view: 'pending' });
              }
            }}
            className={`inline-flex items-center ${
              data.pending.length > 0 ? 'cursor-pointer active:opacity-75' : 'cursor-default'
            }`}
          >
            <span>HSG Global Picker App</span>
            {data.pending.length > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold leading-none">
                {data.pending.length}
              </span>
            )}
          </button>
        }
        showRefresh
        onRefresh={loadOrders}
        leftAction={
          <ActionIcon
            variant="transparent"
            color="white"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open Menu"
          >
            <IconMenu2 size={20} stroke={2} />
          </ActionIcon>
        }
      />

      {/* Subheader: Mantine Tabs + Search Toggle */}
      {route.view !== 'complete' && (
        <Box bg="white" style={{ borderBottom: '1px solid #E2E8F0' }}>
          <Group justify="space-between" wrap="nowrap" gap={0} px="xs">
            <Tabs
              value={subTab}
              onChange={(val) => setSubTab(val || 'All')}
              color="hsgGreen"
              flex={1}
              miw={0}
              styles={{
                list: { flexWrap: 'nowrap', overflowX: 'auto', borderBottom: 'none' },
                tab: {
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '10px 10px',
                  whiteSpace: 'nowrap',
                },
              }}
            >
              <Tabs.List>
                {subTabs.map((t) => (
                  <Tabs.Tab key={t} value={t}>
                    {t}
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs>
            <ActionIcon
              variant={searchOpen ? 'light' : 'subtle'}
              color={searchOpen ? 'hsgGreen' : 'gray'}
              size="md"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search Orders"
            >
              {searchOpen ? <IconX size={16} /> : <IconSearch size={16} />}
            </ActionIcon>
          </Group>

          {searchOpen && (
            <Box px="sm" pb="xs" pt={4}>
              <TextInput
                size="xs"
                radius="md"
                leftSection={<IconSearch size={14} />}
                rightSection={
                  searchQuery ? (
                    <ActionIcon
                      size="xs"
                      variant="subtle"
                      color="gray"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                    >
                      <IconX size={12} />
                    </ActionIcon>
                  ) : null
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.currentTarget.value)}
                placeholder="Search PO, DO, Chain, Location, Mark..."
              />
            </Box>
          )}
        </Box>
      )}

      {/* Main Orders Area */}
      <Box flex={1} style={{ overflowY: 'auto' }}>
        {loading ? (
          <Center h="100%">
            <Loader size="sm" color="hsgGreen" />
          </Center>
        ) : visibleList.length === 0 ? (
          <Center h="100%" p="xl">
            <Stack align="center" gap={4} ta="center">
              <Text size="sm" fw={600} c="dark.6">
                No Orders
              </Text>
              <Text size="xs" c="dimmed">
                No orders match the current view.
              </Text>
            </Stack>
          </Center>
        ) : route.view === 'complete' ? (
          <Stack gap="sm" p="sm">
            {completeGroups.map(([dateStr, items]) => (
              <Stack key={dateStr} gap="xs">
                <Text size="11px" fw={700} c="dimmed" px={2}>
                  {dateStr}
                </Text>
                {items.map((ord) => (
                  <Paper
                    key={ord.doc_number}
                    withBorder
                    radius="md"
                    p="sm"
                    bg="white"
                    onClick={() => navigate({ view: 'detail', docNumber: ord.doc_number })}
                    style={{ cursor: 'pointer' }}
                  >
                    <Group justify="space-between" wrap="nowrap" gap="sm">
                      <Stack gap={2} flex={1} miw={0}>
                        <Text size="xs" fw={700} c="dark">
                          {ord.do_number} · {ord.po_number}
                        </Text>
                        <Text size="xs" c="dimmed" truncate>
                          {ord.chain_name} - {ord.location_name || '-'}
                        </Text>
                      </Stack>
                      <Group gap={6} wrap="nowrap">
                        {ord.deliver_method !== 'Company Delivery' && (
                          <ActionIcon
                            variant="subtle"
                            color="green"
                            onClick={(e) => {
                              e.stopPropagation();
                              openWhatsAppPrep(ord);
                            }}
                            aria-label="Share WhatsApp"
                          >
                            <IconBrandWhatsapp size={16} />
                          </ActionIcon>
                        )}
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLogsOrder(ord);
                          }}
                          aria-label="View Logs"
                        >
                          <IconHistory size={16} />
                        </ActionIcon>
                      </Group>
                    </Group>
                  </Paper>
                ))}
              </Stack>
            ))}
          </Stack>
        ) : (
          <Stack gap="sm" p="sm">
            {visibleList.map((ord) => {
              const relTime = getRelativeTime(ord.create_date || ord.updated_at);
              const isHandoverMethod =
                ord.deliver_method === 'Self Pickup' ||
                ord.deliver_method === 'Outsource Delivery';
              const isDriverOut = ord.fulfillment_status === 'Out for Delivery';

              return (
                <Paper
                  key={ord.doc_number}
                  withBorder
                  radius="md"
                  bg="white"
                  style={{ overflow: 'hidden' }}
                >
                  <UnstyledButton
                    w="100%"
                    onClick={() => {
                      setCheckedSkus({});
                      setPickProofUrls([]);
                      navigate({ view: 'detail', docNumber: ord.doc_number });
                    }}
                    style={{ display: 'flex', alignItems: 'stretch' }}
                  >
                    {ord.mark && (
                      <Center
                        w={84}
                        bg="#F0FDF4"
                        style={{
                          aspectRatio: '1 / 1',
                          borderRight: '1px solid #DCFCE7',
                          flexShrink: 0,
                        }}
                      >
                        <Text size="26px" fw={900} c="#1C2818" lh={1}>
                          {ord.mark}
                        </Text>
                      </Center>
                    )}

                    <Stack gap={4} flex={1} miw={0} p="sm">
                      <Group justify="space-between" wrap="nowrap" gap={6}>
                        <Group gap={6} wrap="nowrap" miw={0}>
                          <Text size="xs" fw={700} c="dark">
                            {ord.do_number}
                          </Text>
                          <Text size="xs" c="dimmed">
                            · {ord.po_number}
                          </Text>
                        </Group>
                        <Text size="11px" c="dimmed" style={{ flexShrink: 0 }}>
                          {relTime}
                        </Text>
                      </Group>

                      <Text size="xs" fw={600} c="dark.7" truncate>
                        {ord.chain_name} - {ord.location_name || '-'}
                      </Text>

                      <Text size="11px" c="dimmed" truncate>
                        {ord.zone} · Delivery {formatDMY(ord.delivery_date)}
                        {ord.deliver_method !== 'Company Delivery' ? ` · ${ord.deliver_method}` : ''}
                      </Text>

                      {ord.fulfillment_type === 'Appointment' && ord.appointment_at && (
                        <Text size="11px" fw={600} c="#166534">
                          Appointment: {formatDMY(ord.appointment_at)}{' '}
                          {formatHM(ord.appointment_at)}
                        </Text>
                      )}
                      {ord.fulfillment_type === 'Urgent' && (
                        <Text size="11px" fw={600} c="red.7">
                          Urgent · Delivery by Today
                        </Text>
                      )}
                      {route.view === 'goods-ready' && isDriverOut && (
                        <Text size="11px" fw={600} c="#166534">
                          Goods with {ord.last_handled_by || 'Driver'}
                        </Text>
                      )}
                    </Stack>
                  </UnstyledButton>

                  {/* Goods Ready Action Bar */}
                  {route.view === 'goods-ready' && (
                    <Group
                      gap="xs"
                      px="sm"
                      py="xs"
                      bg="#F8FAFC"
                      justify="space-between"
                      style={{ borderTop: '1px solid #E2E8F0' }}
                    >
                      <Group gap="xs">
                        {!isDriverOut && (
                          <Button
                            size="compact-xs"
                            variant="subtle"
                            color="gray"
                            leftSection={<IconArrowBackUp size={13} />}
                            onClick={() => setRevertOrderTarget(ord)}
                          >
                            Revert
                          </Button>
                        )}
                        <Button
                          size="compact-xs"
                          variant="subtle"
                          color="dark"
                          leftSection={<IconHistory size={13} />}
                          onClick={() => setLogsOrder(ord)}
                        >
                          Logs
                        </Button>
                      </Group>
                      <Group gap="xs">
                        <Button
                          size="compact-xs"
                          variant="subtle"
                          color="green"
                          leftSection={<IconBrandWhatsapp size={14} />}
                          onClick={() => openWhatsAppPrep(ord)}
                        >
                          WhatsApp
                        </Button>
                        {isHandoverMethod && !isDriverOut && (
                          <Button
                            size="compact-xs"
                            color="hsgGreen"
                            onClick={() => {
                              setHandoverProofUrl('');
                              setHandoverOrder(ord);
                            }}
                          >
                            Handover
                          </Button>
                        )}
                      </Group>
                    </Group>
                  )}
                </Paper>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* Always-visible Footer */}
      <Box
        bg="white"
        pt={8}
        pb="calc(env(safe-area-inset-bottom, 0px) + 14px)"
        style={{ borderTop: '1px solid #E2E8F0', flexShrink: 0 }}
      >
        <Text size="10px" c="dimmed" ta="center">
          HSG Global Pte Ltd
        </Text>
      </Box>

      {/* Mantine Slide-Over Navigation Drawer */}
      <Drawer
        opened={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        size="260px"
        padding={0}
        withCloseButton={false}
      >
        <Stack h="100vh" justify="space-between" gap={0}>
          <Box>
            <Group h={44} px="md" bg="#1C2818" justify="space-between">
              <Text size="sm" fw={700} c="white">
                HSG Picker
              </Text>
              <ActionIcon variant="transparent" color="white" onClick={() => setDrawerOpen(false)}>
                <IconX size={16} />
              </ActionIcon>
            </Group>
            <Stack gap={0}>
              {data.pending.length > 0 && (
                <UnstyledButton
                  w="100%"
                  px="md"
                  py="md"
                  bg={route.view === 'pending' ? '#F0FDF4' : 'white'}
                  onClick={() => {
                    setSubTab('All');
                    navigate({ view: 'pending' });
                    setDrawerOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    borderBottom: '1px solid #F1F5F9',
                  }}
                >
                  <IconClock size={20} color={route.view === 'pending' ? '#166534' : '#475569'} />
                  <Text size="md" fw={600} c={route.view === 'pending' ? '#166534' : 'dark'}>
                    Pending
                  </Text>
                </UnstyledButton>
              )}
              <UnstyledButton
                w="100%"
                px="md"
                py="md"
                bg={route.view === 'goods-ready' ? '#F0FDF4' : 'white'}
                onClick={() => {
                  setSubTab('All');
                  navigate({ view: 'goods-ready' });
                  setDrawerOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  borderBottom: '1px solid #F1F5F9',
                }}
              >
                <IconTruck size={20} color={route.view === 'goods-ready' ? '#166534' : '#475569'} />
                <Text size="md" fw={600} c={route.view === 'goods-ready' ? '#166534' : 'dark'}>
                  Goods Ready
                </Text>
              </UnstyledButton>
              <UnstyledButton
                w="100%"
                px="md"
                py="md"
                bg={route.view === 'complete' ? '#F0FDF4' : 'white'}
                onClick={() => {
                  setSubTab('All');
                  navigate({ view: 'complete' });
                  setDrawerOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  borderBottom: '1px solid #F1F5F9',
                }}
              >
                <IconChecklist
                  size={20}
                  color={route.view === 'complete' ? '#166534' : '#475569'}
                />
                <Text size="md" fw={600} c={route.view === 'complete' ? '#166534' : 'dark'}>
                  Complete
                </Text>
              </UnstyledButton>
            </Stack>
          </Box>
          <Box px="md" pt="sm" pb="calc(env(safe-area-inset-bottom, 0px) + 64px)">
            <Button
              fullWidth
              color="red"
              variant="filled"
              leftSection={<IconLogout size={16} />}
              onClick={() => {
                window.location.hash = '';
                onBack();
              }}
            >
              Exit
            </Button>
          </Box>
        </Stack>
      </Drawer>

      {/* Revert Order Modal */}
      <Modal
        opened={Boolean(revertOrderTarget)}
        onClose={() => setRevertOrderTarget(null)}
        title={`Revert ${revertOrderTarget?.do_number || ''}?`}
        size="xs"
        centered
      >
        <Stack gap="sm">
          <Text size="xs" c="dimmed">
            Move this order back to Pending for re-picking?
          </Text>
          <Group justify="flex-end">
            <Button variant="default" size="xs" onClick={() => setRevertOrderTarget(null)}>
              Cancel
            </Button>
            <Button
              color="red"
              size="xs"
              loading={submitting}
              onClick={() => void handleRevertConfirm()}
            >
              Revert to Pending
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Handover Modal (Self Pickup / Outsource Delivery) */}
      <Modal
        opened={Boolean(handoverOrder)}
        onClose={() => setHandoverOrder(null)}
        title={`Handover — ${handoverOrder?.do_number || ''}`}
        size="sm"
        centered
      >
        {handoverOrder && (
          <Stack gap="sm">
            <Text size="xs" c="dark.6">
              {handoverOrder.chain_name} - {handoverOrder.location_name || '-'} (
              {handoverOrder.deliver_method})
            </Text>
            <Button
              size="xs"
              variant="light"
              color="hsgGreen"
              leftSection={<IconCamera size={14} />}
              onClick={() => handoverFileRef.current?.click()}
            >
              {handoverProofUrl ? 'Retake Handover Photo' : 'Take Handover Proof Photo'}
            </Button>
            <input
              ref={handoverFileRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => void handleHandoverPhotoSelect(e)}
            />
            {handoverProofUrl && (
              <img
                src={handoverProofUrl}
                alt="Handover proof"
                onClick={() => setLightboxUrl(handoverProofUrl)}
                style={{
                  width: '100%',
                  maxHeight: 200,
                  objectFit: 'contain',
                  borderRadius: 8,
                  border: '1px solid #E2E8F0',
                }}
              />
            )}
            <Group justify="flex-end" mt="xs">
              <Button variant="default" size="xs" onClick={() => setHandoverOrder(null)}>
                Cancel
              </Button>
              <Button
                color="hsgGreen"
                size="xs"
                loading={submitting}
                onClick={() => void handleHandoverConfirm()}
              >
                Confirm Handover
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      {/* Logs Modal */}
      <Modal
        opened={Boolean(logsOrder)}
        onClose={() => setLogsOrder(null)}
        title={`Logs — ${logsOrder?.do_number || ''}`}
        size="sm"
        centered
      >
        <Stack gap="xs">
          {(logsOrder?.logs || [])
            .slice()
            .reverse()
            .map((log, i) => (
              <Box
                key={i}
                pb="xs"
                style={{ borderBottom: '1px solid #F1F5F9' }}
              >
                <Group justify="space-between" wrap="nowrap">
                  <Text size="xs" fw={700} c="dark">
                    {log.action}
                  </Text>
                  <Text size="11px" c="dimmed">
                    {formatDMY(log.timestamp)} {formatHM(log.timestamp)}
                  </Text>
                </Group>
                <Text size="11px" c="dimmed">
                  By: {log.actionBy} {log.remark ? `· ${log.remark}` : ''}
                </Text>
                {log.photoUrl && (
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    color="hsgGreen"
                    mt={4}
                    leftSection={<IconPhoto size={12} />}
                    onClick={() => setLightboxUrl(log.photoUrl!)}
                  >
                    View Photo
                  </Button>
                )}
              </Box>
            ))}
        </Stack>
      </Modal>

      {/* WhatsApp Collective Photo & Format Share Modal */}
      <Modal
        opened={Boolean(waShareData)}
        onClose={() => setWaShareData(null)}
        title={`Share to WhatsApp — ${waShareData?.order.do_number || ''}`}
        size="sm"
        centered
      >
        {waShareData && (
          <Stack gap="sm">
            {waShareData.photoUrls.length > 0 && (
              <Group gap="xs" wrap="wrap">
                {waShareData.photoUrls.map((url, idx) => (
                  <img
                    key={idx}
                    src={url}
                    alt={`Proof ${idx + 1}`}
                    onClick={() => setLightboxUrl(url)}
                    style={{
                      width: 64,
                      height: 64,
                      objectFit: 'cover',
                      borderRadius: 8,
                      border: '1px solid #E2E8F0',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </Group>
            )}
            <Box
              p="xs"
              bg="#F8FAFC"
              style={{
                border: '1px solid #E2E8F0',
                borderRadius: 8,
                whiteSpace: 'pre-wrap',
                fontFamily: 'monospace',
                fontSize: 11,
              }}
            >
              {waShareData.shareText}
            </Box>
            <Group justify="flex-end">
              <Button variant="default" size="xs" onClick={() => setWaShareData(null)}>
                Close
              </Button>
              <Button
                color="green"
                size="xs"
                loading={waSharing || waShareData.preparingFiles}
                disabled={waShareData.preparingFiles}
                leftSection={<IconBrandWhatsapp size={15} />}
                onClick={() => void executeWhatsAppShare()}
              >
                {waShareData.preparingFiles ? 'Preparing photos...' : 'Send to WhatsApp'}
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>

      {/* Fullscreen Photo Lightbox */}
      <Modal
        opened={Boolean(lightboxUrl)}
        onClose={() => {
          setLightboxUrl(null);
          setLightboxMark(null);
        }}
        size="lg"
        centered
        padding="xs"
      >
        {lightboxUrl && (
          <Box style={{ position: 'relative', display: 'inline-block', width: '100%' }}>
            <img
              src={lightboxUrl}
              alt={lightboxMark ? `Item ${lightboxMark}` : 'Proof'}
              style={{ width: '100%', maxHeight: '75vh', objectFit: 'contain', display: 'block', borderRadius: 8 }}
            />
            {lightboxMark && (
              <Box
                px={10}
                py={4}
                style={{
                  position: 'absolute',
                  right: 10,
                  bottom: 10,
                  backgroundColor: 'rgba(28, 40, 24, 0.88)',
                  borderRadius: 6,
                }}
              >
                <Text size="sm" fw={800} c="white" lh={1.1}>
                  {lightboxMark}
                </Text>
              </Box>
            )}
          </Box>
        )}
      </Modal>
    </Box>
  );
};
