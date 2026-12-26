import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Link2,
  Lock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  Unlock,
  UserMinus,
  Users,
  XCircle,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { api } from '../lib/api';
import { getSocket } from '../lib/socket';
import { getDiscountedPrice } from '../lib/format';

function PermToggle({ label, enabled, locked, onClick }) {
  return (
    <button
      type="button"
      disabled={locked}
      onClick={onClick}
      aria-pressed={enabled}
      className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition-all ${
        enabled
          ? 'bg-emerald-50 text-[#059669] border-emerald-300'
          : 'bg-slate-100 text-slate-500 border-slate-200'
      } ${locked ? 'cursor-default opacity-90' : 'hover:shadow-xs'}`}
    >
      {enabled ? (
        <Unlock className="w-3 h-3" aria-hidden="true" />
      ) : (
        <Lock className="w-3 h-3" aria-hidden="true" />
      )}
      <span>{label}</span>
    </button>
  );
}

export function GroupShoppingPage({ onOpenAuth, onCheckoutGroup }) {
  const { code } = useParams();
  const navigate = useNavigate();
  const {
    token,
    user,
    products,
    activeFestival,
    formatPrice,
    showToast,
    setActiveGroupCode,
  } = useStore();

  // Hub state (/group)
  const [myRooms, setMyRooms] = useState([]);
  const [roomTitle, setRoomTitle] = useState('Holiday Group Gift Cart');
  const [defaultPerms, setDefaultPerms] = useState({
    canAdd: true,
    canRemove: false,
    canDelete: false,
  });
  const [joinInput, setJoinInput] = useState('');
  const [creating, setCreating] = useState(false);

  // Room state (/group/:code)
  const [session, setSession] = useState(null);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [roomError, setRoomError] = useState('');
  const [onlineCount, setOnlineCount] = useState(1);
  const [copied, setCopied] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [joining, setJoining] = useState(false);

  const loadMyRooms = useCallback(async () => {
    if (!token) return;
    try {
      const res = await api.getMyGroupSessions(token);
      setMyRooms(Array.isArray(res?.data) ? res.data : []);
    } catch {
      // Ignore silent list errors
    }
  }, [token]);

  const loadRoom = useCallback(async () => {
    if (!token || !code) return;
    setLoadingRoom(true);
    setRoomError('');
    try {
      const res = await api.getGroupSession(token, code);
      setSession(res?.data || null);
      if (res?.isMember) {
        setActiveGroupCode(code.toUpperCase());
      }
    } catch (err) {
      setSession(null);
      setRoomError(err.message || 'Room not found or ended.');
    } finally {
      setLoadingRoom(false);
    }
  }, [token, code, setActiveGroupCode]);

  useEffect(() => {
    if (!code) {
      loadMyRooms();
      return;
    }
    loadRoom();
  }, [code, loadMyRooms, loadRoom]);

  // Real-time Socket.IO room subscription
  useEffect(() => {
    if (!code || !token) return undefined;
    const upperCode = code.toUpperCase();
    const socket = getSocket();

    const handleUpdated = (updated) => {
      if (updated?.inviteCode?.toUpperCase() === upperCode) {
        setSession(updated);
      }
    };
    const handleEvent = (evt) => {
      if (evt?.message) showToast(evt.message, 'info');
    };
    const handlePresence = (data) => {
      if (typeof data?.onlineCount === 'number') {
        setOnlineCount(Math.max(1, data.onlineCount));
      }
    };
    const handleEnded = () => {
      setSession(null);
      setRoomError('This group shopping room was ended by the host.');
      setActiveGroupCode('');
    };

    socket.emit('group:join-room', { inviteCode: upperCode });
    socket.on('group:updated', handleUpdated);
    socket.on('group:event', handleEvent);
    socket.on('group:presence', handlePresence);
    socket.on('group:ended', handleEnded);

    return () => {
      socket.emit('group:leave-room', { inviteCode: upperCode });
      socket.off('group:updated', handleUpdated);
      socket.off('group:event', handleEvent);
      socket.off('group:presence', handlePresence);
      socket.off('group:ended', handleEnded);
    };
  }, [code, token, showToast, setActiveGroupCode]);

  async function handleCreateRoom(e) {
    e.preventDefault();
    if (!token) {
      onOpenAuth();
      return;
    }
    setCreating(true);
    try {
      const res = await api.createGroupSession(token, {
        title: roomTitle.trim() || 'Shared Group Cart',
        defaultPermissions: defaultPerms,
      });
      const created = res?.data;
      if (created?.inviteCode) {
        setActiveGroupCode(created.inviteCode);
        showToast(`Created room ${created.inviteCode}!`);
        navigate(`/group/${created.inviteCode}`);
      }
    } catch (err) {
      showToast(err.message || 'Could not create room', 'info');
    } finally {
      setCreating(false);
    }
  }

  function handleJoinFromInput(e) {
    e.preventDefault();
    const raw = joinInput.trim();
    if (!raw) return;
    const match = raw.match(/GRP-[A-Z0-9]{4,10}/i);
    const extracted = match ? match[0].toUpperCase() : raw.split('/').pop().toUpperCase();
    navigate(`/group/${extracted}`);
  }

  async function handleJoinRoom() {
    if (!token || !code) {
      onOpenAuth();
      return;
    }
    setJoining(true);
    try {
      const res = await api.joinGroupSession(token, code);
      setSession(res?.data || null);
      setActiveGroupCode(code.toUpperCase());
      showToast('Joined group shopping room!');
    } catch (err) {
      showToast(err.message || 'Could not join room', 'info');
    } finally {
      setJoining(false);
    }
  }

  async function handleTogglePermission(memberUserId, key, nextVal) {
    try {
      const res = await api.updateGroupPermissions(token, session.inviteCode, memberUserId, {
        [key]: nextVal,
      });
      if (res?.data) setSession(res.data);
    } catch (err) {
      showToast(err.message || 'Could not update permission', 'info');
    }
  }

  async function handleKickMember(memberUserId) {
    try {
      const res = await api.removeGroupMember(token, session.inviteCode, memberUserId);
      if (res?.data) setSession(res.data);
    } catch (err) {
      showToast(err.message || 'Could not remove member', 'info');
    }
  }

  async function handleAddItem(product) {
    try {
      const res = await api.addGroupItem(token, session.inviteCode, product._id, 1);
      if (res?.data) setSession(res.data);
    } catch (err) {
      showToast(err.message || 'Could not add item', 'info');
    }
  }

  async function handleUpdateQty(productId, nextQty) {
    try {
      const res = await api.updateGroupItemQty(token, session.inviteCode, productId, nextQty);
      if (res?.data) setSession(res.data);
    } catch (err) {
      showToast(err.message || 'Action blocked by room permissions', 'info');
    }
  }

  async function handleRemoveItem(productId) {
    try {
      const res = await api.removeGroupItem(token, session.inviteCode, productId);
      if (res?.data) setSession(res.data);
    } catch (err) {
      showToast(err.message || 'Action blocked by room permissions', 'info');
    }
  }

  async function handleClearCart() {
    try {
      const res = await api.clearGroupCart(token, session.inviteCode);
      if (res?.data) setSession(res.data);
    } catch (err) {
      showToast(err.message || 'Only host or members with Delete permission can clear cart', 'info');
    }
  }

  async function handleEndRoom() {
    try {
      await api.endGroupSession(token, session.inviteCode);
      setActiveGroupCode('');
      showToast('Group shopping room ended', 'info');
      navigate('/group');
    } catch (err) {
      showToast(err.message || 'Could not end room', 'info');
    }
  }

  function handleCopyInvite() {
    const link = `${window.location.origin}/group/${session.inviteCode}`;
    navigator.clipboard?.writeText(link).catch(() => {});
    setCopied(true);
    showToast('Invite link copied!');
    window.setTimeout(() => setCopied(false), 2000);
  }

  const productMap = useMemo(() => new Map(products.map((p) => [p._id, p])), [products]);
  const pickerProducts = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return products
      .filter(
        (p) =>
          !q ||
          p.title?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [products, pickerSearch]);

  // Signed-out gate (preserves invite URL)
  if (!user || !token) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-14 text-center">
        <div className="bg-white/95 rounded-2xl border border-slate-200 p-8 shadow-sm space-y-4">
          <div
            style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
          >
            <Users className="w-7 h-7" aria-hidden="true" />
          </div>
          <h1 className="font-display font-extrabold text-2xl text-slate-900">
            {code ? `Join Group Room ${code.toUpperCase()}` : 'Real-Time Group Shopping'}
          </h1>
          <p className="text-sm text-slate-600">
            Sign in to create a shared shopping room, invite friends via link, and manage
            live <strong>Add</strong>, <strong>Remove</strong> &amp; <strong>Delete</strong> permissions.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            style={{ backgroundColor: activeFestival.primary }}
            className="h-11 px-6 rounded-xl text-white font-bold text-sm hover:brightness-95 transition-all"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  // HUB VIEW (/group)
  if (!code) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6"
      >
        <section
          style={{ background: activeFestival.bentoBg }}
          className="rounded-2xl p-6 sm:p-8 text-white shadow-md"
        >
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-3"
            style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New · Live Collaborative Cart</span>
          </span>
          <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
            Real-Time Group Shopping
          </h1>
          <p className="text-xs sm:text-sm text-white/85 mt-1.5 max-w-2xl">
            Create a shared room, send an invite link to friends or family, and control who can{' '}
            <strong>Add</strong> items, <strong>Remove</strong> single items, or{' '}
            <strong>Delete</strong> the whole cart — synced instantly across screens.
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Create Room */}
          <form
            onSubmit={handleCreateRoom}
            className="lg:col-span-7 bg-white/95 rounded-2xl border border-slate-200 p-6 space-y-4 shadow-xs"
          >
            <h2 className="font-display font-bold text-lg text-slate-900">
              Start a New Group Cart
            </h2>
            <div>
              <label htmlFor="room-title" className="block text-xs font-bold text-slate-700 mb-1">
                Room Name
              </label>
              <input
                id="room-title"
                type="text"
                required
                value={roomTitle}
                onChange={(e) => setRoomTitle(e.target.value)}
                placeholder="Christmas Family Gift Cart"
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm focus:border-[var(--theme-primary)] focus:outline-none"
              />
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700 mb-2">
                Default Permissions for Invited Friends (User 2)
              </p>
              <div className="flex flex-wrap gap-2">
                <PermToggle
                  label="Can Add"
                  enabled={defaultPerms.canAdd}
                  onClick={() => setDefaultPerms((p) => ({ ...p, canAdd: !p.canAdd }))}
                />
                <PermToggle
                  label="Can Remove"
                  enabled={defaultPerms.canRemove}
                  onClick={() => setDefaultPerms((p) => ({ ...p, canRemove: !p.canRemove }))}
                />
                <PermToggle
                  label="Can Delete (Clear All)"
                  enabled={defaultPerms.canDelete}
                  onClick={() => setDefaultPerms((p) => ({ ...p, canDelete: !p.canDelete }))}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                You can toggle any member&apos;s permissions live at any time inside the room.
              </p>
            </div>

            <button
              type="submit"
              disabled={creating}
              style={{ backgroundColor: activeFestival.ctaBg }}
              className="h-11 px-5 rounded-xl text-white font-bold text-sm inline-flex items-center gap-2 hover:brightness-110 disabled:opacity-60 transition-all"
            >
              <Link2 className="w-4 h-4" aria-hidden="true" />
              {creating ? 'Creating Room...' : 'Create Room & Generate Invite Link'}
            </button>
          </form>

          {/* Join via Invite Code */}
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleJoinFromInput}
              className="bg-white/95 rounded-2xl border border-slate-200 p-6 space-y-3 shadow-xs"
            >
              <h2 className="font-display font-bold text-lg text-slate-900">
                Join via Invite Link or Code
              </h2>
              <input
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder="GRP-XXXXXX or full invite URL"
                className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm focus:border-[var(--theme-primary)] focus:outline-none"
              />
              <button
                type="submit"
                style={{ backgroundColor: activeFestival.primary }}
                className="w-full h-10 rounded-xl text-white font-bold text-sm hover:brightness-95 transition-all"
              >
                Open Invite Room
              </button>
            </form>

            {myRooms.length > 0 && (
              <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Your Active Rooms ({myRooms.length})
                </h3>
                <div className="space-y-2">
                  {myRooms.map((room) => (
                    <Link
                      key={room._id}
                      to={`/group/${room.inviteCode}`}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 hover:bg-[var(--theme-surface-tint)] border border-slate-200 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{room.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {room.inviteCode} · {room.members?.length || 1} members · {room.items?.length || 0} items
                        </p>
                      </div>
                      <span
                        style={{ color: activeFestival.primary }}
                        className="text-xs font-extrabold shrink-0"
                      >
                        Open →
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  // ROOM VIEW (/group/:code)
  if (loadingRoom) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (roomError || !session) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-14 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 space-y-4">
          <XCircle className="w-10 h-10 text-red-500 mx-auto" aria-hidden="true" />
          <h1 className="font-display font-bold text-xl text-slate-900">
            {roomError || 'Room unavailable'}
          </h1>
          <Link
            to="/group"
            style={{ backgroundColor: activeFestival.primary }}
            className="inline-flex items-center h-10 px-5 rounded-xl text-white text-sm font-bold"
          >
            Back to Group Shopping Hub
          </Link>
        </div>
      </div>
    );
  }

  const currentMember = session.members.find((m) => String(m.userId) === String(user.id));
  const isHost = String(session.hostId) === String(user.id);
  const perms = isHost
    ? { canAdd: true, canRemove: true, canDelete: true }
    : currentMember?.permissions || { canAdd: false, canRemove: false, canDelete: false };

  // Invite Join Gate (User 2 sees invite preview before joining)
  if (!currentMember && !isHost) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-14 text-center">
        <div className="bg-white/95 rounded-2xl border border-slate-200 p-8 shadow-md space-y-4">
          <div
            style={{ backgroundColor: activeFestival.surfaceTint, color: activeFestival.primary }}
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
          >
            <Users className="w-7 h-7" aria-hidden="true" />
          </div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Invited by {session.hostName}
          </p>
          <h1 className="font-display font-extrabold text-2xl text-slate-900">
            {session.title}
          </h1>
          <p className="text-xs text-slate-600">
            Code: <strong>{session.inviteCode}</strong> · {session.members.length} members ·{' '}
            {session.items.length} items in shared cart
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <PermToggle label="Add" enabled={session.defaultPermissions?.canAdd !== false} locked />
            <PermToggle label="Remove" enabled={Boolean(session.defaultPermissions?.canRemove)} locked />
            <PermToggle label="Delete" enabled={Boolean(session.defaultPermissions?.canDelete)} locked />
          </div>
          <button
            type="button"
            disabled={joining}
            onClick={handleJoinRoom}
            style={{ backgroundColor: activeFestival.ctaBg }}
            className="w-full h-11 rounded-xl text-white font-bold text-sm hover:brightness-110 transition-all"
          >
            {joining ? 'Joining...' : 'Accept Invite & Join Group Cart'}
          </button>
        </div>
      </div>
    );
  }

  const enrichedItems = session.items.map((item) => {
    const liveProduct = productMap.get(item.productId);
    const basePrice = liveProduct?.price ?? item.price;
    const unitPrice =
      liveProduct?.pricing?.finalPrice ?? getDiscountedPrice(basePrice, item.discountPercentage);
    return {
      ...item,
      product: liveProduct || {
        _id: item.productId,
        title: item.title,
        thumbnail: item.thumbnail,
        price: item.price,
      },
      unitPrice,
      lineTotal: unitPrice * item.quantity,
    };
  });

  const groupTotal = enrichedItems.reduce((sum, i) => sum + i.lineTotal, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-5"
    >
      {/* Live Room Header */}
      <div
        style={{ background: activeFestival.bentoBg }}
        className="rounded-2xl p-5 sm:p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/group"
              className="text-xs font-bold text-white/80 hover:text-white inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              All Rooms
            </Link>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-300/40 text-emerald-100 text-[10px] font-extrabold uppercase">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              LIVE · {onlineCount} Online
            </span>
            <span
              className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase"
              style={{ backgroundColor: activeFestival.accent, color: activeFestival.accentText }}
            >
              {isHost ? 'Host (User 1)' : 'Member (User 2)'}
            </span>
          </div>
          <h1 className="font-display font-extrabold text-xl sm:text-2xl">{session.title}</h1>
          <p className="text-xs text-white/80">
            Invite Code: <strong className="font-mono">{session.inviteCode}</strong> · Host:{' '}
            {session.hostName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyInvite}
            className="h-10 px-4 rounded-xl bg-white text-slate-900 hover:bg-[#FFE500] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-[#059669]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Invite Link Copied!' : 'Copy Invite Link'}</span>
          </button>

          {isHost && (
            <button
              type="button"
              onClick={handleEndRoom}
              className="h-10 px-3.5 rounded-xl bg-black/25 hover:bg-red-700/80 border border-white/20 text-white text-xs font-bold transition-colors"
            >
              End Room
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Shared Cart + Quick Add Picker */}
        <div className="lg:col-span-8 space-y-5">
          {/* Your Permissions Banner (for Member / User 2) */}
          {!isHost && (
            <div className="bg-white/95 rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Your Live Permissions (Controlled by {session.hostName})
                </p>
                <p className="text-[11px] text-slate-500">
                  Updates instantaneously when host toggles access
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <PermToggle label={perms.canAdd ? 'Add: Allowed' : 'Add: Locked'} enabled={perms.canAdd} locked />
                <PermToggle label={perms.canRemove ? 'Remove: Allowed' : 'Remove: Locked'} enabled={perms.canRemove} locked />
                <PermToggle label={perms.canDelete ? 'Delete: Allowed' : 'Delete: Locked'} enabled={perms.canDelete} locked />
              </div>
            </div>
          )}

          {/* Shared Items Card */}
          <section className="bg-white/95 rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" style={{ color: activeFestival.primary }} />
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Shared Group Cart ({enrichedItems.reduce((s, i) => s + i.quantity, 0)})
                </h2>
              </div>

              {enrichedItems.length > 0 && (
                <button
                  type="button"
                  disabled={!perms.canDelete}
                  onClick={handleClearCart}
                  title={perms.canDelete ? 'Delete all items from shared cart' : 'Requires Delete permission from host'}
                  className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
                    perms.canDelete
                      ? 'border-red-200 text-red-700 hover:bg-red-50'
                      : 'border-slate-200 text-slate-400 cursor-not-allowed bg-slate-50'
                  }`}
                >
                  {perms.canDelete ? <Trash2 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>Delete All</span>
                </button>
              )}
            </div>

            <div className="p-5 space-y-3">
              {enrichedItems.length === 0 ? (
                <div className="text-center py-8 text-sm text-slate-500">
                  Shared cart is empty. Pick products below to add together in real time!
                </div>
              ) : (
                enrichedItems.map((item) => (
                  <div
                    key={item.productId}
                    className="flex flex-col sm:flex-row sm:items-center gap-3.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-16 h-16 rounded-xl bg-white border border-slate-200 object-contain p-1.5 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.productId}`}
                        className="font-display font-bold text-sm text-slate-900 hover:text-[var(--theme-primary)] truncate block"
                      >
                        {item.title}
                      </Link>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Added by <strong className="text-slate-700">{item.addedByName}</strong> ·{' '}
                        {formatPrice(item.unitPrice)} each
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                        <button
                          type="button"
                          disabled={!perms.canRemove}
                          onClick={() => handleUpdateQty(item.productId, item.quantity - 1)}
                          aria-label={`Decrease ${item.title}`}
                          title={perms.canRemove ? 'Decrease quantity' : 'Requires Remove permission'}
                          className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed rounded-l-lg"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={!perms.canAdd}
                          onClick={() => handleUpdateQty(item.productId, item.quantity + 1)}
                          aria-label={`Increase ${item.title}`}
                          title={perms.canAdd ? 'Increase quantity' : 'Requires Add permission'}
                          className="w-8 h-8 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed rounded-r-lg"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-display font-bold text-sm text-slate-900 w-20 text-right">
                        {formatPrice(item.lineTotal)}
                      </span>

                      <button
                        type="button"
                        disabled={!perms.canRemove && !perms.canDelete}
                        onClick={() => handleRemoveItem(item.productId)}
                        aria-label={`Remove ${item.title}`}
                        title={
                          perms.canRemove || perms.canDelete
                            ? 'Remove item'
                            : 'Requires Remove permission from host'
                        }
                        className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:text-slate-300 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                      >
                        {perms.canRemove || perms.canDelete ? (
                          <Trash2 className="w-4 h-4" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {enrichedItems.length > 0 && (
              <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-slate-500 font-semibold block">
                    Total Shared Cart
                  </span>
                  <span className="font-display font-extrabold text-xl text-slate-900">
                    {formatPrice(groupTotal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onCheckoutGroup(enrichedItems, groupTotal)}
                  style={{ backgroundColor: activeFestival.ctaBg }}
                  className="h-11 px-5 rounded-xl text-white text-sm font-bold hover:brightness-110 transition-all"
                >
                  Checkout Group Cart →
                </button>
              </div>
            )}
          </section>

          {/* Quick Add Product Picker */}
          <section className="bg-white/95 rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-slate-900">
                Quick Add Products
              </h2>
              {!perms.canAdd && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-[11px] font-bold">
                  <Lock className="w-3 h-3" /> Add Locked by Host
                </span>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Search products to add to the shared cart..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:bg-white focus:border-[var(--theme-primary)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {pickerProducts.map((p) => {
                const price = p.pricing?.finalPrice ?? getDiscountedPrice(p.price, p.discountPercentage);
                return (
                  <div
                    key={p._id}
                    className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-2 bg-white"
                  >
                    <div className="flex items-center gap-2.5">
                      <img
                        src={p.thumbnail}
                        alt={p.title}
                        loading="lazy"
                        decoding="async"
                        className="w-12 h-12 rounded-lg bg-slate-50 object-contain p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{p.title}</p>
                        <p className="text-xs font-extrabold text-[#059669]">{formatPrice(price)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!perms.canAdd}
                      onClick={() => handleAddItem(p)}
                      style={
                        perms.canAdd
                          ? { backgroundColor: activeFestival.primary }
                          : undefined
                      }
                      className={`h-8 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-all ${
                        perms.canAdd
                          ? 'text-white hover:brightness-95'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      {perms.canAdd ? <Plus className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
                      <span>{perms.canAdd ? 'Add to Group' : 'Locked'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Sidebar: Members & Permission Toggles + Live Activity */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Members & Host Permission Controls */}
          <section className="bg-white/95 rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4" style={{ color: activeFestival.primary }} />
              <span>Members &amp; Permissions ({session.members.length})</span>
            </h2>

            <div className="space-y-3">
              {session.members.map((m) => {
                const memberIsHost = m.role === 'host' || String(m.userId) === String(session.hostId);
                return (
                  <div
                    key={m.userId}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          style={{
                            backgroundColor: memberIsHost ? activeFestival.primary : '#334155',
                          }}
                          className="w-7 h-7 rounded-full text-white text-xs font-extrabold inline-flex items-center justify-center shrink-0"
                        >
                          {(m.name || 'U').charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate flex items-center gap-1">
                            {m.name}
                            {memberIsHost && (
                              <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                            )}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {memberIsHost ? 'Room Host · Full Control' : m.email}
                          </p>
                        </div>
                      </div>

                      {isHost && !memberIsHost && (
                        <button
                          type="button"
                          onClick={() => handleKickMember(m.userId)}
                          aria-label={`Remove ${m.name} from room`}
                          title="Remove member"
                          className="w-7 h-7 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center"
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {!memberIsHost && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200/70">
                        <PermToggle
                          label="Add"
                          enabled={Boolean(m.permissions?.canAdd)}
                          locked={!isHost}
                          onClick={() =>
                            handleTogglePermission(m.userId, 'canAdd', !m.permissions?.canAdd)
                          }
                        />
                        <PermToggle
                          label="Remove"
                          enabled={Boolean(m.permissions?.canRemove)}
                          locked={!isHost}
                          onClick={() =>
                            handleTogglePermission(m.userId, 'canRemove', !m.permissions?.canRemove)
                          }
                        />
                        <PermToggle
                          label="Delete"
                          enabled={Boolean(m.permissions?.canDelete)}
                          locked={!isHost}
                          onClick={() =>
                            handleTogglePermission(m.userId, 'canDelete', !m.permissions?.canDelete)
                          }
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Live Activity Feed */}
          <section className="bg-white/95 rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
            <h2 className="font-display font-bold text-sm text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#059669]" />
              <span>Live Activity Feed</span>
            </h2>
            <ul className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs">
              {(session.activityLog || []).map((entry, idx) => (
                <li
                  key={entry._id || idx}
                  className="border-l-2 border-slate-200 pl-2.5 py-0.5 text-slate-600"
                >
                  <strong className="text-slate-900">{entry.actorName}</strong> {entry.action}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </motion.div>
  );
}
