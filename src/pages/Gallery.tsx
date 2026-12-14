import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { Tilt3DCard, Reveal3D } from "@/components/ui/MotionPrimitives";
import {
  Images,
  Heart,
  Upload,
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Filter,
  Plus,
  Trash2,
  Shield,
  Clock,
  Sparkles,
  CheckCircle2,
  Loader2,
  FolderPlus,
} from "lucide-react";

export interface GalleryImage {
  id: string;
  url: string;
  caption?: string;
}

export interface GalleryAlbum {
  id: string;
  title: string;
  category: "Map Ekspedisi" | "Map Obstacle" | "Map Hangout" | "Lighting Showcase" | "Realistic Terrain";
  description: string;
  author: string;
  date: string;
  likesCount: number;
  likedUserIds: string[];
  images: GalleryImage[];
}

interface GalleryProps {
  onNotify?: (msg: string, type?: "success" | "error" | "info") => void;
}

const LOCAL_STORAGE_GALLERY_KEY = "joverse_user_uploaded_albums_v2";

// Kompresi gambar client-side agar 1-20 foto aman dikirim ke Discord Webhook & batas 4.5MB Vercel
async function compressImageToDataUrl(
  file: File,
  maxDim = 1080,
  quality = 0.72
): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return resolve(e.target?.result as string);
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = () => resolve(e.target?.result as string);
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const Gallery: React.FC<GalleryProps> = ({ onNotify }) => {
  const { user, openStaffLogin } = useAuth();
  const isOwnerOrAdmin = user?.role === "owner" || user?.role === "admin";

  const [albums, setAlbums] = useState<GalleryAlbum[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_GALLERY_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Lightbox Modal State
  const [activeAlbum, setActiveAlbum] = useState<GalleryAlbum | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [albumToDelete, setAlbumToDelete] = useState<GalleryAlbum | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>("");
  const [newCategory, setNewCategory] = useState<GalleryAlbum["category"]>("Map Obstacle");
  const [newDescription, setNewDescription] = useState<string>("");
  const [uploadedImages, setUploadedImages] = useState<{ url: string; caption?: string }[]>([]);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Fetch albums & real-time polling every 5s (sinkron 100% dari Discord Webhook backend)
  useEffect(() => {
    let isCancelled = false;

    try {
      localStorage.removeItem("joverse_user_uploaded_albums");
    } catch {}

    const fetchGallery = async () => {
      try {
        const res = await fetch(`/api/gallery?_t=${Date.now()}`, {
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          const data = await res.json();
          if (!isCancelled && Array.isArray(data.albums)) {
            setAlbums(data.albums);
            try {
              localStorage.setItem(
                LOCAL_STORAGE_GALLERY_KEY,
                JSON.stringify(data.albums)
              );
            } catch {}
          }
        }
      } catch (err) {
        console.warn("Gallery fetch warning:", err);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    fetchGallery();
    const timer = setInterval(() => {
      if (!document.hidden) fetchGallery();
    }, 5000);

    return () => {
      isCancelled = true;
      clearInterval(timer);
    };
  }, []);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeAlbum) return;
      if (e.key === "Escape") {
        setActiveAlbum(null);
      } else if (e.key === "ArrowLeft") {
        setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : activeAlbum.images.length - 1));
      } else if (e.key === "ArrowRight") {
        setActiveImageIndex((prev) => (prev < activeAlbum.images.length - 1 ? prev + 1 : 0));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeAlbum]);

  // Handle Like Toggle Real-Time (synced via Discord Webhook)
  const handleToggleLike = async (albumId: string) => {
    let guestId = localStorage.getItem("joverse_guest_id");
    if (!guestId) {
      guestId = Math.random().toString(36).substring(2, 9);
      localStorage.setItem("joverse_guest_id", guestId);
    }
    const discordName = localStorage.getItem("joverse_discord_username") || "";
    const currentUserId = user?.username || `guest_${guestId}`;
    const displayName = user?.username || discordName || "Pengunjung Web";

    // Optimistic UI update
    setAlbums((prev) => {
      const updated = prev.map((alb) => {
        if (alb.id !== albumId) return alb;
        const hasLiked = alb.likedUserIds.includes(currentUserId);
        return {
          ...alb,
          likesCount: hasLiked ? Math.max(0, alb.likesCount - 1) : alb.likesCount + 1,
          likedUserIds: hasLiked
            ? alb.likedUserIds.filter((id) => id !== currentUserId)
            : [...alb.likedUserIds, currentUserId],
        };
      });
      try {
        localStorage.setItem(LOCAL_STORAGE_GALLERY_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_like",
          albumId,
          userId: currentUserId,
          username: displayName,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAlbums((prev) =>
          prev.map((alb) =>
            alb.id === albumId
              ? {
                  ...alb,
                  likesCount: data.likesCount,
                  likedUserIds: Array.isArray(data.likedUserIds)
                    ? data.likedUserIds
                    : alb.likedUserIds,
                }
              : alb
          )
        );
      }
    } catch (err) {
      console.warn("Like sync warning:", err);
    }
  };

  // Handle Delete Single Photo from Album (Owner/Admin)
  const handleDeleteCurrentPhoto = async () => {
    if (!activeAlbum) return;
    if (activeAlbum.images.length <= 1) {
      setAlbumToDelete(activeAlbum);
      return;
    }
    const targetPhoto = activeAlbum.images[activeImageIndex];
    const updatedImages = activeAlbum.images.filter((_, idx) => idx !== activeImageIndex);
    const updatedAlbum = { ...activeAlbum, images: updatedImages };
    setActiveAlbum(updatedAlbum);
    setActiveImageIndex((prev) => Math.max(0, prev - 1));
    setAlbums((prev) => {
      const updated = prev.map((a) => (a.id === activeAlbum.id ? updatedAlbum : a));
      try {
        localStorage.setItem(LOCAL_STORAGE_GALLERY_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_photo",
          albumId: activeAlbum.id,
          photoId: targetPhoto?.id,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.albums)) {
          setAlbums(json.albums);
        }
      }
    } catch {}

    onNotify?.("Foto berhasil dihapus secara permanen dari showcase album!", "success");
  };

  // Handle Delete Album (Owner / Admin only)
  const handleDeleteAlbum = async (albumId: string) => {
    setIsDeleting(true);
    // Optimistic local removal
    setAlbums((prev) => {
      const updated = prev.filter((a) => a.id !== albumId);
      try {
        localStorage.setItem(LOCAL_STORAGE_GALLERY_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });

    if (activeAlbum?.id === albumId) {
      setActiveAlbum(null);
    }

    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "delete_album",
          albumId,
        }),
      });

      if (res.ok) {
        onNotify?.("Showcase album berhasil dihapus dari galeri!", "success");
      } else {
        onNotify?.("Album dihapus dari penyimpanan lokal.", "info");
      }
    } catch (err) {
      console.warn("Delete album error:", err);
      onNotify?.("Album dihapus dari tampilan lokal.", "info");
    } finally {
      setIsDeleting(false);
      setAlbumToDelete(null);
    }
  };

  // Handle File Selection (1-20 Images) with strict format/size validation & compression
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    setUploadError("");
    const rawFiles = Array.from(e.target.files);
    const allowedTypes = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
    const validFiles = rawFiles.filter(
      (f) => allowedTypes.has(f.type.toLowerCase()) && f.size <= 15 * 1024 * 1024
    );

    if (validFiles.length < rawFiles.length) {
      onNotify?.(
        "Sebagian file dilewati: hanya format JPG, PNG, WEBP maksimal 15MB yang didukung.",
        "info"
      );
    }
    if (validFiles.length === 0) return;

    const remainingSlots = 20 - uploadedImages.length;
    if (remainingSlots <= 0) {
      onNotify?.("Maksimal 20 gambar per showcase album telah tercapai!", "error");
      return;
    }

    const filesToProcess = validFiles.slice(0, remainingSlots);
    const totalCount = uploadedImages.length + filesToProcess.length;
    const maxDim = totalCount > 10 ? 860 : 1080;
    const quality = totalCount > 10 ? 0.62 : 0.72;
    setIsCompressing(true);

    try {
      const compressedList = await Promise.all(
        filesToProcess.map(async (file) => {
          const compressed = await compressImageToDataUrl(file, maxDim, quality);
          const defaultName = file.name
            .replace(/\.[^/.]+$/, "")
            .replace(/[_-]/g, " ")
            .trim();
          return {
            url: compressed,
            caption: defaultName,
          };
        })
      );

      setUploadedImages((prev) => {
        const combined = [...prev, ...compressedList];
        return combined.slice(0, 20);
      });
      onNotify?.(`${filesToProcess.length} foto berhasil dimuat & siap diedit namanya!`, "success");
    } catch (err) {
      console.error("Compression error:", err);
      onNotify?.("Gagal memproses beberapa file gambar.", "error");
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Submit Album Baru secara nyata ke Discord Webhook Backend
  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError("");

    if (!newTitle.trim()) {
      setUploadError("Harap isi judul showcase album terlebih dahulu.");
      return;
    }

    if (uploadedImages.length === 0) {
      setUploadError("Harap pilih minimal 1 foto showcase (maksimal 20 foto).");
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(25);

    const authorName = user?.username
      ? `${user.username} (${user.role === "owner" ? "Owner" : "Admin"})`
      : "Joverse Studio (Owner)";

    const progressTimer = window.setInterval(() => {
      setUploadProgress((p) => (p < 88 ? p + 9 : p));
    }, 350);

    try {
      const res = await fetch("/api/gallery", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_album",
          title: newTitle.trim(),
          category: newCategory,
          description: newDescription.trim(),
          author: authorName,
          images: uploadedImages,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg =
          data?.error ||
          `Upload gagal (HTTP ${res.status}). Pastikan Anda login staf & webhook terkonfigurasi.`;
        setUploadError(msg);
        onNotify?.(msg, "error");
        return;
      }

      setUploadProgress(100);
      if (Array.isArray(data.albums)) {
        setAlbums(data.albums);
        try {
          localStorage.setItem(LOCAL_STORAGE_GALLERY_KEY, JSON.stringify(data.albums));
        } catch {}
      } else if (data.album) {
        setAlbums((prev) => {
          const updated = [data.album, ...prev];
          try {
            localStorage.setItem(LOCAL_STORAGE_GALLERY_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }

      onNotify?.(
        "Showcase berhasil diupload permanen ke Discord Webhook & langsung tampil untuk semua pengguna!",
        "success"
      );
      setIsUploadModalOpen(false);
      setNewTitle("");
      setNewDescription("");
      setUploadedImages([]);
      setUploadError("");
    } catch {
      const msg = "Koneksi ke server galeri terputus saat upload. Silakan coba lagi.";
      setUploadError(msg);
      onNotify?.(msg, "error");
    } finally {
      window.clearInterval(progressTimer);
      setIsSubmitting(false);
      setUploadProgress(0);
    }
  };

  const handleOpenUpload = () => {
    if (!isOwnerOrAdmin) {
      openStaffLogin();
      onNotify?.("Login sebagai Owner atau Admin untuk mengunggah showcase ke Gallery.", "info");
      return;
    }
    setIsUploadModalOpen(true);
  };

  const categories = [
    "Semua",
    "Map Ekspedisi",
    "Map Obstacle",
    "Map Hangout",
    "Lighting Showcase",
    "Realistic Terrain",
  ];

  const filteredAlbums =
    selectedCategory === "Semua"
      ? albums
      : albums.filter((alb) => alb.category === selectedCategory);

  const currentUserId = user?.username || "guest_" + (localStorage.getItem("joverse_guest_id") || "visitor");

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8 animate-fadeIn">
      {/* ── HEADER SECTION ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs font-semibold text-zinc-300 font-mono mb-3">
            <Images className="w-3.5 h-3.5 text-white" />
            <span>ROBLOX BUILD SHOWCASE &middot; LIVE GALLERY</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-['Sora']">
            Joverse Build Gallery
          </h1>
          <p className="text-sm text-zinc-400 mt-2 max-w-2xl leading-relaxed">
            Kumpulan dokumentasi visual &amp; screenshot hasil map yang telah kami bangun di Roblox Studio. Setiap album memuat 1 hingga 20 gambar visual resolusi tinggi yang dapat diunggah langsung dari web.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenUpload}
            className="px-5 py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-all shadow-md active:scale-95 cursor-pointer flex items-center gap-2 font-mono"
          >
            <Plus className="w-4 h-4 text-zinc-950" />
            <span>Upload Showcase Baru</span>
          </button>
        </div>
      </div>

      {/* ── CATEGORY FILTER PILLS ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Filter className="w-4 h-4 text-zinc-500 shrink-0 ml-1 mr-2" />
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              selectedCategory === cat
                ? "bg-white text-zinc-950 shadow-md border border-white"
                : "bg-zinc-900/80 text-zinc-400 hover:text-white border border-white/5 hover:border-white/15"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* ── ALBUMS GRID (KOTAK-KOTAK PORTOFOLIO) ── */}
      {isLoading && albums.length === 0 ? (
        <div className="py-20 text-center text-zinc-500 text-sm font-mono animate-pulse">
          Memuat showcase galeri real-time...
        </div>
      ) : filteredAlbums.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-zinc-950/60 border border-dashed border-white/15 space-y-4 max-w-xl mx-auto my-12">
          <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-zinc-400">
            <FolderPlus className="w-8 h-8 text-zinc-300" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white font-['Sora']">
              Galeri Masih Kosong
            </h3>
            <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
              Belum ada foto showcase yang diunggah. Klik tombol di bawah untuk mengunggah dokumentasi foto map Roblox pertama Anda (1 hingga 20 foto)!
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenUpload}
            className="px-5 py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-all shadow-md active:scale-95 cursor-pointer inline-flex items-center gap-2 font-mono"
          >
            <Plus className="w-4 h-4 text-zinc-950" />
            <span>Upload Showcase Sekarang</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {filteredAlbums.map((album, albIdx) => {
            const hasLiked = album.likedUserIds.includes(currentUserId);
            const coverImage = album.images[0]?.url || "";
            const previewThumbnails = album.images.slice(1, 4);
            const extraCount = Math.max(0, album.images.length - 4);

            return (
              <Reveal3D key={album.id} delayMs={albIdx * 60} className="h-full">
                <Tilt3DCard intensity={5} className="h-full">
                  <div
                    className="group h-full rounded-2xl bg-zinc-950/80 border border-white/10 hover:border-white/25 transition-colors overflow-hidden flex flex-col shadow-xl hover:shadow-2xl"
                  >
                {/* Main Cover Image Container (Full Image Visible, No Cropping + Ambient Backdrop) */}
                <div
                  className="relative aspect-video w-full bg-zinc-950 cursor-pointer overflow-hidden flex items-center justify-center group"
                  onClick={() => {
                    setActiveAlbum(album);
                    setActiveImageIndex(0);
                  }}
                >
                  {/* Blurred Ambient Backdrop */}
                  <img
                    src={coverImage}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover blur-xl opacity-35 scale-125 pointer-events-none"
                  />
                  {/* Full Uncropped High-Res Image */}
                  <img
                    src={coverImage}
                    alt={album.title}
                    className="relative z-10 max-h-full max-w-full object-contain group-hover:scale-[1.03] transition-transform duration-300 drop-shadow-2xl select-none"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />

                  {/* Photo Count Badge */}
                  <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/15 text-[11px] font-mono font-bold text-white flex items-center gap-1.5 shadow">
                    <Images className="w-3.5 h-3.5 text-zinc-300" />
                    <span>{album.images.length} Gambar</span>
                  </div>

                  {/* Category Pill */}
                  <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-lg bg-white/15 backdrop-blur-md border border-white/20 text-[10px] font-bold text-white shadow uppercase font-mono">
                    {album.category}
                  </div>

                  {/* Hover Overlay Icon */}
                  <div className="absolute inset-0 z-20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30 backdrop-blur-[2px]">
                    <span className="px-3 py-1.5 rounded-xl bg-white text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow-xl">
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>Buka Showcase (Full)</span>
                    </span>
                  </div>
                </div>

                {/* Mini Preview Thumbnails (Full Contain Preview) */}
                {album.images.length > 1 && (
                  <div className="grid grid-cols-4 gap-1.5 p-2 bg-zinc-900/60 border-b border-white/5">
                    {previewThumbnails.map((img, idx) => (
                      <div
                        key={img.id}
                        className="relative aspect-video rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity border border-white/10 bg-zinc-950 flex items-center justify-center"
                        onClick={() => {
                          setActiveAlbum(album);
                          setActiveImageIndex(idx + 1);
                        }}
                      >
                        <img
                          src={img.url}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover blur-md opacity-30 pointer-events-none"
                        />
                        <img
                          src={img.url}
                          alt="preview"
                          className="relative z-10 max-h-full max-w-full object-contain"
                          loading="lazy"
                        />
                      </div>
                    ))}
                    {extraCount > 0 && (
                      <div
                        className="aspect-video rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-xs font-mono font-bold text-white cursor-pointer transition-all"
                        onClick={() => {
                          setActiveAlbum(album);
                          setActiveImageIndex(3);
                        }}
                      >
                        +{extraCount}
                      </div>
                    )}
                  </div>
                )}

                {/* Album Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-white group-hover:text-zinc-200 transition-colors line-clamp-1 font-['Sora']">
                      {album.title}
                    </h3>
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {album.description}
                    </p>
                  </div>

                  {/* Footer & Real-Time Like Button */}
                  <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-500">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] truncate">
                      <Clock className="w-3 h-3 text-zinc-500 shrink-0" />
                      <span className="truncate">{album.date}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Like Action */}
                      <button
                        type="button"
                        onClick={() => handleToggleLike(album.id)}
                        className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-mono text-xs font-bold transition-all cursor-pointer ${
                          hasLiked
                            ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                            : "bg-white/5 text-zinc-400 hover:text-white border border-white/10"
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            hasLiked ? "fill-rose-500 text-rose-500 scale-110" : ""
                          } transition-transform`}
                        />
                        <span>{album.likesCount}</span>
                      </button>

                      {/* View All Photos Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveAlbum(album);
                          setActiveImageIndex(0);
                        }}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 cursor-pointer transition-all"
                        title="Lihat Semua Foto"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Album Button (Owner/Admin Only) */}
                      {isOwnerOrAdmin && (
                        <button
                          type="button"
                          onClick={() => setAlbumToDelete(album)}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 cursor-pointer transition-all"
                          title="Hapus Showcase Album Ini"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                  </div>
                </Tilt3DCard>
              </Reveal3D>
            );
          })}
        </div>
      )}

      {/* ── FULLSCREEN LIGHTBOX / CAROUSEL MODAL (EXPANSIVE HIGH-RES DISPLAY) ── */}
      {activeAlbum && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl p-2 sm:p-4 animate-fadeIn"
          onClick={() => setActiveAlbum(null)}
        >
          <div
            className="relative w-full max-w-[96vw] xl:max-w-7xl bg-zinc-950 border border-white/20 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[96vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Lightbox Header */}
            <div className="px-5 py-3.5 bg-zinc-900/90 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5 truncate">
                <span className="text-xs font-mono font-bold text-white px-2.5 py-1 rounded-md bg-white/10 border border-white/15">
                  {activeImageIndex + 1} / {activeAlbum.images.length}
                </span>
                <h4 className="text-sm sm:text-base font-bold text-white truncate font-['Sora']">
                  {activeAlbum.title}
                </h4>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleLike(activeAlbum.id)}
                  className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-mono text-xs font-bold transition-all cursor-pointer ${
                    activeAlbum.likedUserIds.includes(currentUserId)
                      ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                      : "bg-white/5 text-zinc-300 border border-white/10 hover:text-white"
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      activeAlbum.likedUserIds.includes(currentUserId) ? "fill-rose-500 text-rose-500" : ""
                    }`}
                  />
                  <span>{activeAlbum.likesCount} Suka</span>
                </button>

                {isOwnerOrAdmin && (
                  <>
                    {activeAlbum.images.length > 1 && (
                      <button
                        type="button"
                        onClick={handleDeleteCurrentPhoto}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer border border-transparent hover:border-rose-500/20 flex items-center gap-1 text-xs"
                        title="Hapus foto saat ini dari album"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline font-mono text-[11px]">Hapus Foto</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setAlbumToDelete(activeAlbum)}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer border border-transparent hover:border-rose-500/20 flex items-center gap-1 text-xs"
                      title="Hapus seluruh album ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline font-mono text-[11px]">Hapus Album</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setActiveAlbum(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
                  title="Tutup (Esc)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Main Image Display (Maximum Full Resolution, 100% Uncropped) */}
            <div className="relative flex-1 bg-black/90 flex items-center justify-center overflow-auto p-2 sm:p-4 min-h-[360px] sm:min-h-[520px]">
              {/* Blurred Ambient Glow behind ultra-wide screenshots */}
              <img
                src={activeAlbum.images[activeImageIndex]?.url}
                alt=""
                className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-20 pointer-events-none"
              />

              <img
                src={activeAlbum.images[activeImageIndex]?.url}
                alt={activeAlbum.images[activeImageIndex]?.caption || "Showcase Photo"}
                className="relative z-10 max-h-[80vh] w-auto max-w-full object-contain select-none transition-all drop-shadow-2xl rounded-lg"
              />

              {/* Prev Button */}
              <button
                type="button"
                onClick={() =>
                  setActiveImageIndex((prev) =>
                    prev > 0 ? prev - 1 : activeAlbum.images.length - 1
                  )
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer shadow-2xl"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              {/* Next Button */}
              <button
                type="button"
                onClick={() =>
                  setActiveImageIndex((prev) =>
                    prev < activeAlbum.images.length - 1 ? prev + 1 : 0
                  )
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/70 hover:bg-black/90 text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer shadow-2xl"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>

            {/* Dedicated Caption Bar - Rapi, Tengah & Jelas */}
            {activeAlbum.images[activeImageIndex]?.caption && (
              <div className="px-4 py-2.5 bg-zinc-950/90 border-t border-white/10 text-xs text-zinc-200 text-center font-mono flex items-center justify-center gap-2 shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                <span>{activeAlbum.images[activeImageIndex].caption}</span>
              </div>
            )}

            {/* Thumbnails Strip */}
            <div className="p-3 bg-zinc-950 border-t border-white/10 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
              {activeAlbum.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    activeImageIndex === idx
                      ? "border-white scale-105 shadow-md"
                      : "border-transparent opacity-50 hover:opacity-100"
                  }`}
                >
                  <img src={img.url} alt="thumbnail" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── UPLOAD MODAL (1-20 FOTO, CLEAN & RAPI, TIDAK KEPOTONG) ── */}
      {isUploadModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5"
          onClick={() => !isSubmitting && setIsUploadModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] bg-zinc-950 border border-white/15 rounded-2xl shadow-2xl relative flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header (Fixed at top) */}
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-white/10 shrink-0 bg-zinc-950">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-white">
                  <Upload className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white font-['Sora']">
                    Upload Showcase Album Baru
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Pilih 1 hingga 20 foto &middot; Berikan nama/keterangan pada setiap foto
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                disabled={isSubmitting}
                className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form id="upload-album-form" onSubmit={handleCreateAlbum} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 custom-scrollbar">
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                  Judul Map / Showcase Build:
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Mount Nerava - High Altitude Lighting Showcase"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                    Kategori Map:
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white focus:border-white/40 focus:outline-none cursor-pointer"
                  >
                    <option value="Map Obstacle">Map Obstacle</option>
                    <option value="Map Ekspedisi">Map Ekspedisi</option>
                    <option value="Map Hangout">Map Hangout</option>
                    <option value="Lighting Showcase">Lighting Showcase</option>
                    <option value="Realistic Terrain">Realistic Terrain</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                    Kapasitas Slot Gambar:
                  </label>
                  <div className="px-3.5 py-2.5 rounded-xl bg-zinc-900/80 border border-white/10 text-xs text-zinc-300 font-mono flex items-center justify-between">
                    <span>{uploadedImages.length} / 20 Foto</span>
                    {uploadedImages.length > 0 && (
                      <span className="text-emerald-400 flex items-center gap-1 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Siap Publikasi
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                  Deskripsi / Catatan Build:
                </label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Tuliskan spesifikasi build, tema map, tata cahaya, atau mekanik checkpoint..."
                  rows={2}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-xs text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none resize-none"
                />
              </div>

              {/* Upload Dropzone */}
              <div>
                <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                  Pilih File Foto (Bisa pilih sekaligus hingga 20 gambar):
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div
                  onClick={() => !isCompressing && fileInputRef.current?.click()}
                  className="p-5 sm:p-6 rounded-xl border-2 border-dashed border-white/15 bg-zinc-900/40 hover:bg-zinc-900/80 hover:border-white/30 transition-all cursor-pointer text-center space-y-2"
                >
                  {isCompressing ? (
                    <div className="space-y-2 py-2">
                      <Loader2 className="w-6 h-6 text-white animate-spin mx-auto" />
                      <p className="text-xs text-zinc-300 font-mono">
                        Mengompresi gambar agar pas &amp; cepat diupload...
                      </p>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-6 h-6 text-zinc-400 mx-auto" />
                      <p className="text-xs font-bold text-white">
                        Klik untuk Memilih Gambar (Maksimal 20 Foto Sekaligus)
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono">
                        Mendukung PNG, JPG, WEBP &middot; Resolusi optimal &amp; bebas lag
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Image Previews with EDITABLE CAPTION PER IMAGE! */}
              {uploadedImages.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-semibold text-zinc-300">
                      Foto Terpilih ({uploadedImages.length}/20) — Ubah Nama Tiap Gambar:
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadedImages([])}
                      className="text-rose-400 hover:text-rose-300 hover:underline cursor-pointer text-[11px]"
                    >
                      Hapus Semua
                    </button>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto p-2 bg-zinc-900/60 rounded-xl border border-white/10 custom-scrollbar">
                    {uploadedImages.map((img, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-3 p-2 rounded-lg bg-zinc-900 border border-white/5 hover:border-white/15 transition-all"
                      >
                        <div className="relative w-16 h-12 rounded-md overflow-hidden shrink-0 border border-white/10">
                          <img src={img.url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                          <span className="absolute bottom-0.5 left-0.5 px-1 rounded bg-black/80 text-[9px] font-mono text-zinc-300">
                            {idx === 0 ? "Cover" : `#${idx + 1}`}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <label className="text-[10px] text-zinc-400 block mb-0.5 font-mono">
                            Nama Foto #{idx + 1}:
                          </label>
                          <input
                            type="text"
                            value={img.caption || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setUploadedImages((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, caption: val } : item))
                              );
                            }}
                            placeholder={`Contoh: Area Tebing Checkpoint ${idx + 1}`}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs text-white placeholder-zinc-500 focus:border-white/40 focus:outline-none"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => setUploadedImages((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-white/5 cursor-pointer shrink-0"
                          title="Hapus foto ini"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 leading-relaxed">
                  {uploadError}
                </div>
              )}

              {isSubmitting && (
                <div className="space-y-1.5 p-3 rounded-xl bg-white/[0.04] border border-white/10">
                  <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300">
                    <span>Mengirim gambar ke Discord Webhook...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-sky-400 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </form>

            {/* Modal Footer (Fixed at bottom) */}
            <div className="p-4 border-t border-white/10 bg-zinc-950/95 shrink-0 flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono text-zinc-400">
                {uploadedImages.length > 0 ? `${uploadedImages.length} foto siap dipublikasikan` : "Pilih foto untuk memulai"}
              </span>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white transition-all cursor-pointer"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  form="upload-album-form"
                  disabled={isSubmitting || isCompressing || uploadedImages.length === 0 || !newTitle.trim()}
                  className="px-5 py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer flex items-center gap-2 font-mono"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Mempublikasikan...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-zinc-950" />
                      <span>Publikasikan ke Galeri</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL KONFIRMASI HAPUS SHOWCASE ALBUM (OWNER/ADMIN) ── */}
      {albumToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fadeIn"
          onClick={() => !isDeleting && setAlbumToDelete(null)}
        >
          <div
            className="w-full max-w-md bg-zinc-950 border border-white/20 rounded-2xl p-6 space-y-4 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white font-['Sora']">
                  Hapus Album Showcase
                </h3>
                <p className="text-xs text-zinc-400">
                  Tindakan ini permanen dan menghapus foto dari galeri
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-900/70 border border-white/5 space-y-1.5">
              <p className="text-xs text-zinc-300">
                Apakah Anda yakin ingin menghapus album showcase:
              </p>
              <p className="text-sm font-bold text-white font-mono">
                "{albumToDelete.title}"
              </p>
              <p className="text-[11px] text-zinc-500 font-mono">
                Kategori: {albumToDelete.category} &middot; {albumToDelete.images.length} Foto
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAlbumToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white transition-all cursor-pointer"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={() => handleDeleteAlbum(albumToDelete.id)}
                disabled={isDeleting}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-rose-950/50"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Permanen</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
