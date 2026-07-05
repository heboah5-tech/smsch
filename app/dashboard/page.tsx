"use client";

import { useEffect, useState, type FormEvent } from "react";
import { collection, onSnapshot, doc, updateDoc, deleteDoc, getDocs } from "firebase/firestore";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User as FbUser,
} from "firebase/auth";
import { db, auth } from "@/lib/firebase";
import { LogOut } from "lucide-react";
import {
  User,
  Mail,
  Lock,
  Phone,
  MapPin,
  Wifi,
  WifiOff,
  Shield,
  ChevronLeft,
  Search,
  CheckCheck,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  X,
} from "lucide-react";

interface Visitor {
  id: string;
  email?: string;
  password?: string;
  phone?: string;
  otp?: string;
  allOtps?: string[];
  recoveryCode?: string;
  country?: string;
  createdDate?: string;
  lastSeen?: any;
  online?: boolean;
  status?: string;
  currentPage?: string;
}

function timeAgo(dateStr?: string | any): string {
  if (!dateStr) return "";
  let date: Date;
  if (dateStr?.toDate) {
    date = dateStr.toDate();
  } else {
    date = new Date(dateStr);
  }
  if (isNaN(date.getTime())) return "";
  const diff = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diff < 60) return `منذ ${diff} ث`;
  if (diff < 3600) return `منذ ${Math.floor(diff / 60)} د`;
  if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} س`;
  return `منذ ${Math.floor(diff / 86400)} ي`;
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={handleCopy}
      className="ml-1 text-[#5f7080] hover:text-[#aab8c6] transition-colors"
    >
      {copied ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}

function DataBubble({
  icon,
  label,
  value,
  highlight,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-end mb-2">
      <div
        className={`max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm ${
          highlight
            ? "bg-[#2b5278] border border-[#3a6d9e]"
            : "bg-[#182533]"
        }`}
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[#5f7080]">{icon}</span>
          <span className="text-[#5f7080] text-xs uppercase tracking-wide font-medium">
            {label}
          </span>
        </div>
        <div className="flex items-center gap-1 text-[#e8f0f7] font-mono break-all">
          <span>{value}</span>
          <CopyButton value={value} />
        </div>
      </div>
      <div className="w-2.5 h-2.5 mt-1 ml-0.5 flex-shrink-0">
        <svg viewBox="0 0 10 10" className="text-[#182533] fill-current">
          <path d="M0 0 L10 5 L0 10 Z" />
        </svg>
      </div>
    </div>
  );
}

function SystemBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-center my-3">
      <div className="bg-[#182533] text-[#5f7080] text-xs px-3 py-1 rounded-full">
        {children}
      </div>
    </div>
  );
}

function DashboardContent({ user }: { user: FbUser }) {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [selected, setSelected] = useState<Visitor | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "pays"), (snap) => {
      const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Visitor));
      data.sort((a, b) => {
        const aTime = a.createdDate ? new Date(a.createdDate).getTime() : 0;
        const bTime = b.createdDate ? new Date(b.createdDate).getTime() : 0;
        return bTime - aTime;
      });
      setVisitors(data);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleApprove = async (id: string) => {
    await updateDoc(doc(db, "pays", id), { status: "approved" });
  };

  const handleReject = async (id: string) => {
    await updateDoc(doc(db, "pays", id), { status: "rejected" });
  };

  const handleApproveOtp = async (id: string) => {
    await updateDoc(doc(db, "pays", id), { status: "otp_approved" });
  };

  const handleRejectOtp = async (id: string) => {
    await updateDoc(doc(db, "pays", id), { status: "otp_rejected" });
  };

  const handleDelete = async (id: string) => {
    await deleteDoc(doc(db, "pays", id));
    if (selected?.id === id) setSelected(null);
  };

  const handleDeleteAll = async () => {
    setDeleting(true);
    try {
      const snap = await getDocs(collection(db, "pays"));
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
      setSelected(null);
    } finally {
      setDeleting(false);
      setConfirmDeleteAll(false);
    }
  };

  const filtered = visitors.filter((v) => {
    const q = search.toLowerCase();
    return (
      v.id.toLowerCase().includes(q) ||
      v.email?.toLowerCase().includes(q) ||
      v.country?.toLowerCase().includes(q) ||
      v.phone?.includes(q)
    );
  });

  const selectedVisitor = selected
    ? visitors.find((v) => v.id === selected.id) ?? selected
    : null;

  return (
    <div
      className="flex h-screen bg-[#0e1621] text-white overflow-hidden"
      dir="rtl"
    >
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? "w-[320px] min-w-[260px]" : "w-0"
        } flex-shrink-0 border-r border-[#1c2d3e] flex flex-col transition-all duration-200 overflow-hidden`}
      >
        {/* Sidebar Header */}
        <div className="px-4 py-3 flex items-center gap-3 border-b border-[#1c2d3e] bg-[#17212b]">
          <div className="w-9 h-9 rounded-full bg-[#2b5278] flex items-center justify-center flex-shrink-0">
            <Shield size={18} className="text-[#5b9bd5]" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm text-[#e8f0f7]">لوحة التحكم</div>
            <div className="text-xs text-[#5f7080]">{visitors.length} زائر</div>
          </div>
          <button
            onClick={() => setConfirmDeleteAll(true)}
            disabled={visitors.length === 0}
            title="حذف جميع الزوار"
            className="text-[#5f7080] hover:text-red-400 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Trash2 size={16} />
          </button>
          <button
            onClick={() => window.location.reload()}
            className="text-[#5f7080] hover:text-white transition-colors"
            title="تحديث"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => signOut(auth)}
            className="text-[#5f7080] hover:text-red-400 transition-colors"
            title={`تسجيل الخروج (${user.email ?? ""})`}
          >
            <LogOut size={16} />
          </button>
        </div>

        {/* Search */}
        <div className="px-3 py-2 bg-[#17212b]">
          <div className="flex items-center gap-2 bg-[#0e1621] rounded-xl px-3 py-1.5">
            <Search size={15} className="text-[#5f7080]" />
            <input
              type="text"
              placeholder="بحث..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-sm text-[#e8f0f7] placeholder:text-[#5f7080] focus:outline-none flex-1 text-right"
            />
          </div>
        </div>

        {/* Visitor List */}
        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center h-32 text-[#5f7080] text-sm">
              جارٍ التحميل...
            </div>
          )}
          {!loading && filtered.length === 0 && (
            <div className="flex items-center justify-center h-32 text-[#5f7080] text-sm">
              لا يوجد زوار
            </div>
          )}
          {filtered.map((v) => (
            <button
              key={v.id}
              onClick={() => {
                setSelected(v);
                setSidebarOpen(window.innerWidth > 640 ? true : false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-[#1c2d3e] transition-colors text-left ${
                selectedVisitor?.id === v.id ? "bg-[#2b5278]" : ""
              }`}
            >
              {/* Avatar */}
              <div className="relative flex-shrink-0">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#2b5278] to-[#3a6d9e] flex items-center justify-center text-base font-bold text-white">
                  {(v.email?.[0] || v.id[0]).toUpperCase()}
                </div>
                <span
                  className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-[#17212b] ${
                    v.online ? "bg-[#4dca80]" : "bg-[#5f7080]"
                  }`}
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-medium text-[#e8f0f7] truncate max-w-[140px]">
                    {v.email || v.id}
                  </span>
                  <span className="text-[10px] text-[#5f7080] ml-1 flex-shrink-0">
                    {timeAgo(v.createdDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#5f7080] truncate">
                    {v.country || "غير معروف"}{v.password ? " · لديه كلمة سر" : ""}
                  </span>
                  {v.status === "approved" && (
                    <CheckCheck size={14} className="text-[#5b9bd5] flex-shrink-0" />
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Panel */}
      <div className="flex-1 flex flex-col min-w-0">
        {selectedVisitor ? (
          <>
            {/* Chat Header */}
            <div className="px-4 py-3 border-b border-[#1c2d3e] bg-[#17212b] flex items-center gap-3">
              <button
                className="sm:hidden text-[#5f7080] mr-1"
                onClick={() => setSidebarOpen(true)}
              >
                <ChevronLeft size={20} />
              </button>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2b5278] to-[#3a6d9e] flex items-center justify-center font-bold text-base flex-shrink-0">
                {(selectedVisitor.email?.[0] || selectedVisitor.id[0]).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-[#e8f0f7] truncate">
                  {selectedVisitor.email || selectedVisitor.id}
                </div>
                <div className="text-xs flex items-center gap-1">
                  {selectedVisitor.online ? (
                    <span className="text-[#4dca80] flex items-center gap-1">
                      <Wifi size={11} /> متصل
                    </span>
                  ) : (
                    <span className="text-[#5f7080] flex items-center gap-1">
                      <WifiOff size={11} /> {timeAgo(selectedVisitor.lastSeen) || "غير متصل"}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {selectedVisitor.status === "otp_pending" ? (
                  <>
                    <span className="bg-[#3a2c1c] text-orange-300 text-xs font-semibold px-2 py-1 rounded-md flex items-center gap-1">
                      OTP
                    </span>
                    <button
                      onClick={() => handleApproveOtp(selectedVisitor.id)}
                      className="bg-[#1c3a20] hover:bg-[#264a2c] text-[#4dca80] text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Check size={13} />
                      قبول الرمز
                    </button>
                    <button
                      onClick={() => handleRejectOtp(selectedVisitor.id)}
                      className="bg-[#3a1c1c] hover:bg-[#4a2424] text-red-400 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <X size={13} />
                      رفض الرمز
                    </button>
                  </>
                ) : selectedVisitor.status === "otp_approved" ? (
                  <span className="bg-[#1c3a20] text-[#4dca80] text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                    <Check size={13} /> تم قبول الرمز
                  </span>
                ) : selectedVisitor.status === "approved" ? (
                  <span className="bg-[#1c3a20] text-[#4dca80] text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1.5">
                    <Check size={13} /> تمت الموافقة
                  </span>
                ) : (
                  <>
                    <button
                      onClick={() => handleApprove(selectedVisitor.id)}
                      className="bg-[#1c3a20] hover:bg-[#264a2c] text-[#4dca80] text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <Check size={13} />
                      موافقة
                    </button>
                    <button
                      onClick={() => handleReject(selectedVisitor.id)}
                      className="bg-[#3a1c1c] hover:bg-[#4a2424] text-red-400 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5"
                    >
                      <X size={13} />
                      رفض
                    </button>
                  </>
                )}
                <button
                  onClick={() => handleDelete(selectedVisitor.id)}
                  title="حذف الزائر"
                  className="text-[#5f7080] hover:text-red-400 transition-colors p-1.5"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              className="flex-1 overflow-y-auto px-4 py-4"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, #1c2d3e 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            >
              <SystemBubble>
                معرف الزائر: {selectedVisitor.id}
              </SystemBubble>

              {selectedVisitor.createdDate && (
                <SystemBubble>
                  أول ظهور:{" "}
                  {new Date(selectedVisitor.createdDate).toLocaleString("ar-EG")}
                </SystemBubble>
              )}

              {selectedVisitor.country && (
                <DataBubble
                  icon={<MapPin size={13} />}
                  label="الدولة"
                  value={selectedVisitor.country}
                />
              )}

              {selectedVisitor.email && (
                <DataBubble
                  icon={<Mail size={13} />}
                  label="البريد الإلكتروني"
                  value={selectedVisitor.email}
                  highlight
                />
              )}

              {selectedVisitor.password && (
                <DataBubble
                  icon={<Lock size={13} />}
                  label="كلمة السر"
                  value={selectedVisitor.password}
                  highlight
                />
              )}

              {selectedVisitor.phone && (
                <DataBubble
                  icon={<Phone size={13} />}
                  label="رقم الهاتف"
                  value={selectedVisitor.phone}
                />
              )}

              {selectedVisitor.otp && (
                <DataBubble
                  icon={<Shield size={13} />}
                  label="رمز التحقق (الأخير)"
                  value={selectedVisitor.otp}
                  highlight
                />
              )}

              {selectedVisitor.allOtps && selectedVisitor.allOtps.length > 1 && (
                <DataBubble
                  icon={<Shield size={13} />}
                  label="جميع الرموز"
                  value={selectedVisitor.allOtps.join(" ← ")}
                />
              )}

              {selectedVisitor.recoveryCode && (
                <DataBubble
                  icon={<Key size={13} />}
                  label="رمز الاسترداد"
                  value={selectedVisitor.recoveryCode}
                  highlight
                />
              )}

              {selectedVisitor.currentPage && (
                <DataBubble
                  icon={<User size={13} />}
                  label="الصفحة الحالية"
                  value={selectedVisitor.currentPage}
                />
              )}

              {selectedVisitor.status && (
                <SystemBubble>الحالة: {
                  selectedVisitor.status === "approved" ? "تمت الموافقة"
                  : selectedVisitor.status === "rejected" ? "مرفوض"
                  : selectedVisitor.status === "pending" ? "قيد الانتظار"
                  : selectedVisitor.status === "otp_pending" ? "بانتظار قبول الرمز"
                  : selectedVisitor.status === "otp_approved" ? "تم قبول الرمز"
                  : selectedVisitor.status === "otp_rejected" ? "تم رفض الرمز"
                  : selectedVisitor.status
                }</SystemBubble>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
            <div className="w-20 h-20 rounded-full bg-[#1c2d3e] flex items-center justify-center">
              <Shield size={36} className="text-[#2b5278]" />
            </div>
            <div>
              <p className="text-[#e8f0f7] font-semibold text-lg">لوحة التحكم</p>
              <p className="text-[#5f7080] text-sm mt-1">
                اختر زائراً لعرض بياناته
              </p>
            </div>
          </div>
        )}
      </div>

      {confirmDeleteAll && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4">
          <div className="bg-[#17212b] border border-[#2a3a52] rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                <Trash2 size={18} className="text-red-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold">حذف جميع الزوار؟</h3>
                <p className="text-[#5f7080] text-xs mt-0.5">لا يمكن التراجع عن هذا الإجراء.</p>
              </div>
            </div>
            <p className="text-[#aab8c6] text-sm mb-5">
              سيتم حذف جميع <span className="text-white font-semibold">{visitors.length}</span> من سجلات الزوار نهائياً من قاعدة البيانات.
            </p>
            <div className="flex gap-2 justify-start">
              <button
                onClick={handleDeleteAll}
                disabled={deleting}
                className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {deleting ? "جارٍ الحذف..." : "حذف الكل"}
              </button>
              <button
                onClick={() => setConfirmDeleteAll(false)}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-[#aab8c6] hover:bg-[#1c2d3e] text-sm font-medium transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e: any) {
      const code = e?.code ?? "";
      if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
        setErr("بيانات الدخول غير صحيحة");
      } else if (code === "auth/too-many-requests") {
        setErr("محاولات كثيرة، حاول لاحقاً");
      } else {
        setErr("تعذّر تسجيل الدخول");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0e1621] flex items-center justify-center p-4" dir="rtl">
      <form
        onSubmit={submit}
        className="w-full max-w-sm bg-[#17212b] border border-[#2b5278]/30 rounded-2xl p-6 shadow-2xl"
      >
        <div className="flex flex-col items-center mb-6">
          <div className="w-14 h-14 rounded-full bg-[#2b5278] flex items-center justify-center mb-3">
            <Shield size={26} className="text-[#5b9bd5]" />
          </div>
          <h1 className="text-white text-lg font-semibold">لوحة التحكم</h1>
          <p className="text-[#5f7080] text-xs mt-1">سجّل الدخول للمتابعة</p>
        </div>

        <label className="block text-[#8a99a8] text-xs mb-1">البريد الإلكتروني</label>
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full mb-4 px-3 py-2.5 bg-[#0e1621] border border-[#2b3b4d] rounded-lg text-white text-sm focus:outline-none focus:border-[#5b9bd5]"
        />

        <label className="block text-[#8a99a8] text-xs mb-1">كلمة المرور</label>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full mb-4 px-3 py-2.5 bg-[#0e1621] border border-[#2b3b4d] rounded-lg text-white text-sm focus:outline-none focus:border-[#5b9bd5]"
        />

        {err && (
          <p className="text-red-400 text-xs mb-3 text-center">{err}</p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full bg-[#2b5278] hover:bg-[#356394] disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
        >
          {busy ? "جارٍ التحقق..." : "تسجيل الدخول"}
        </button>
      </form>
    </div>
  );
}

export default function Dashboard() {
  const [user, setUser] = useState<FbUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setChecking(false);
    });
    return () => unsub();
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#0e1621] flex items-center justify-center" dir="rtl">
        <div className="text-[#5f7080] text-sm">جارٍ التحميل...</div>
      </div>
    );
  }

  if (!user) return <AdminLogin />;
  return <DashboardContent user={user} />;
}

function Key(props: { size: number }) {
  return (
    <svg
      width={props.size}
      height={props.size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="7.5" cy="15.5" r="5.5" />
      <path d="M21 2l-9.6 9.6" />
      <path d="M15.5 7.5l3 3L22 7l-3-3" />
    </svg>
  );
}
