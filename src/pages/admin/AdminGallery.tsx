import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, FolderPlus, Upload, ImageIcon, Eye } from "lucide-react";
import { artworkSchema, categorySchema } from "@/lib/validations/admin";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import soldOutStamp from "@/assets/sold-out-stamp.png";

const AdminGallery = () => {
  const queryClient = useQueryClient();
  const [artworkDialogOpen, setArtworkDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [editingArtwork, setEditingArtwork] = useState<{ id: string } | null>(null);
  const [selectedArtwork, setSelectedArtwork] = useState<{
    id: string;
    title: string;
    artist?: string | null;
    description?: string | null;
    image_url: string;
    category_id?: string | null;
    medium?: string | null;
    dimensions?: string | null;
    year?: string | null;
    is_sold_out?: boolean;
    created_at?: string;
    gallery_categories?: { name: string } | null;
  } | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const detailContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (detailDialogOpen && detailContentRef.current) {
      const timer = setTimeout(() => {
        detailContentRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [detailDialogOpen]);

  const [form, setForm] = useState({
    title: "",
    artist: "",
    description: "",
    image_url: "",
    category_id: "",
    medium: "",
    dimensions: "",
    year: "",
    is_sold_out: false,
  });

  const { data: categories } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("gallery_categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: artworks, isLoading } = useQuery({
    queryKey: ["admin-artworks"],
    queryFn: async () => {
      const { data, error } = await supabase.from("gallery_artworks").select("*, gallery_categories(name)").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const upsertArtwork = useMutation({
    mutationFn: async () => {
      const parsed = artworkSchema.safeParse(form);
      if (!parsed.success) {
        const firstError = parsed.error.issues[0]?.message ?? "입력값을 확인해주세요";
        throw new Error(firstError);
      }
      const payload = {
        title: form.title,
        artist: form.artist || null,
        description: form.description || null,
        image_url: form.image_url,
        category_id: form.category_id || null,
        medium: form.medium || null,
        dimensions: form.dimensions || null,
        year: form.year || null,
        is_sold_out: form.is_sold_out,
      };
      if (editingArtwork) {
        const { error } = await supabase.from("gallery_artworks").update(payload).eq("id", editingArtwork.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("gallery_artworks").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-artworks"] });
      queryClient.invalidateQueries({ queryKey: ["gallery-artworks"] });
      setArtworkDialogOpen(false);
      resetForm();
      toast({ title: editingArtwork ? "수정되었습니다" : "추가되었습니다" });
    },
    onError: (err: Error) => {
      toast({ title: err.message || "작업에 실패했습니다", variant: "destructive" });
    },
  });

  const deleteArtwork = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("gallery_artworks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-artworks"] });
      toast({ title: "삭제되었습니다" });
    },
  });

  const addCategory = useMutation({
    mutationFn: async () => {
      const parsed = categorySchema.safeParse({ name: newCategory });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "카테고리 이름을 확인해주세요");
      }
      const { error } = await supabase.from("gallery_categories").insert({ name: newCategory });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      setCategoryDialogOpen(false);
      setNewCategory("");
      toast({ title: "카테고리가 추가되었습니다" });
    },
    onError: (err: Error) => {
      toast({ title: err.message || "추가에 실패했습니다", variant: "destructive" });
    },
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("gallery_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      toast({ title: "카테고리가 삭제되었습니다" });
    },
  });

  const resetForm = () => {
    setForm({ title: "", artist: "", description: "", image_url: "", category_id: "", medium: "", dimensions: "", year: "", is_sold_out: false });
    setEditingArtwork(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast({ title: "JPG, PNG, WebP, GIF 파일만 업로드 가능합니다", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "파일 크기는 10MB 이하여야 합니다", variant: "destructive" });
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const filePath = `gallery/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("images")
        .upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("images").getPublicUrl(filePath);
      setForm((prev) => ({ ...prev, image_url: urlData.publicUrl }));
      toast({ title: "이미지가 업로드되었습니다" });
    } catch (err) {
      console.error(err);
      toast({ title: "이미지 업로드에 실패했습니다", variant: "destructive" });
    }
    setUploading(false);
  };

  const openEdit = (artwork: { id: string; title: string; artist?: string | null; description?: string | null; image_url: string; category_id?: string | null; medium?: string | null; dimensions?: string | null; year?: string | null; is_sold_out?: boolean }) => {
    setEditingArtwork(artwork);
    setForm({
      title: artwork.title,
      artist: artwork.artist || "",
      description: artwork.description || "",
      image_url: artwork.image_url,
      category_id: artwork.category_id || "",
      medium: artwork.medium || "",
      dimensions: artwork.dimensions || "",
      year: artwork.year || "",
      is_sold_out: !!artwork.is_sold_out,
    });
    setArtworkDialogOpen(true);
  };

  const openDetail = (artwork: typeof selectedArtwork) => {
    setSelectedArtwork(artwork);
    setDetailDialogOpen(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-light">갤러리 관리</h1>
          <p className="mt-1 text-sm text-muted-foreground">작품과 카테고리를 관리합니다</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <FolderPlus className="mr-1.5 h-3.5 w-3.5" />
                카테고리
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>카테고리 관리</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="새 카테고리 이름"
                  />
                  <Button size="sm" onClick={() => addCategory.mutate()} disabled={!newCategory.trim()}>
                    추가
                  </Button>
                </div>
                <div className="space-y-2">
                  {categories?.map((cat) => (
                    <div key={cat.id} className="flex items-center justify-between rounded-md border border-border/60 p-3">
                      <span className="text-sm">{cat.name}</span>
                      <button
                        onClick={() => deleteCategory.mutate(cat.id)}
                        className="text-xs text-muted-foreground hover:text-destructive"
                      >
                        삭제
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={artworkDialogOpen} onOpenChange={(open) => { setArtworkDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                작품 추가
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingArtwork ? "작품 수정" : "작품 추가"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground">제목 *</label>
                  <Input value={form.title} onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">이미지 *</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                  <div className="mt-1 space-y-2">
                    {form.image_url ? (
                      <div className="relative aspect-video w-full overflow-hidden rounded-md border border-border bg-muted">
                        <img src={form.image_url} alt="미리보기" className="h-full w-full object-cover" />
                        {form.is_sold_out && (
                          <img
                            src={soldOutStamp}
                            alt="Sold Out"
                            className="pointer-events-none absolute left-1/2 top-1/2 w-1/2 max-w-[200px] -translate-x-1/2 -translate-y-1/2 -rotate-12 select-none opacity-90 drop-shadow-md"
                          />
                        )}
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          className="absolute bottom-2 right-2"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading}
                        >
                          변경
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="flex w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border py-8 text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                      >
                        {uploading ? (
                          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        ) : (
                          <Upload className="h-6 w-6" />
                        )}
                        <span className="text-sm">{uploading ? "업로드 중..." : "이미지를 선택하세요"}</span>
                      </button>
                    )}
                  </div>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">카테고리</label>
                  <Select value={form.category_id} onValueChange={(v) => setForm(prev => ({ ...prev, category_id: v }))}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="선택" /></SelectTrigger>
                    <SelectContent>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">작가</label>
                    <Input value={form.artist} onChange={(e) => setForm(prev => ({ ...prev, artist: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">연도</label>
                    <Input value={form.year} onChange={(e) => setForm(prev => ({ ...prev, year: e.target.value }))} className="mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground">재료</label>
                    <Input value={form.medium} onChange={(e) => setForm(prev => ({ ...prev, medium: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground">크기</label>
                    <Input value={form.dimensions} onChange={(e) => setForm(prev => ({ ...prev, dimensions: e.target.value }))} className="mt-1" />
                  </div>
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">설명</label>
                  <Textarea value={form.description} onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))} className="mt-1" />
                </div>
                <div className="flex items-center justify-between rounded-md border border-border/60 p-3">
                  <div>
                    <p className="text-sm font-medium">Sold Out 표시</p>
                    <p className="text-xs text-muted-foreground">활성화하면 갤러리에 품절 배지가 표시됩니다</p>
                  </div>
                  <Switch
                    checked={form.is_sold_out}
                    onCheckedChange={(checked) => setForm(prev => ({ ...prev, is_sold_out: checked }))}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => { setArtworkDialogOpen(false); resetForm(); }}>취소</Button>
                  <Button onClick={() => upsertArtwork.mutate()} disabled={!form.title || !form.image_url || upsertArtwork.isPending}>
                    {editingArtwork ? "수정" : "추가"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          </div>
        ) : artworks && artworks.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {artworks.map((artwork) => (
              <div key={artwork.id} className="group overflow-hidden rounded-lg border border-border/60">
                <div
                  className="relative aspect-square cursor-pointer overflow-hidden bg-warm/30"
                  onClick={() => openDetail(artwork)}
                >
                  <img
                    src={artwork.image_url}
                    alt={artwork.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {(artwork as { is_sold_out?: boolean }).is_sold_out && (
                    <img
                      src={soldOutStamp}
                      alt="Sold Out"
                      className="pointer-events-none absolute left-1/2 top-1/2 w-2/3 max-w-[160px] -translate-x-1/2 -translate-y-1/2 -rotate-12 select-none opacity-90 drop-shadow-md"
                    />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-foreground/0 transition-colors group-hover:bg-foreground/25">
                    <Eye className="h-8 w-8 text-background opacity-0 drop-shadow-md transition-opacity group-hover:opacity-100" />
                  </div>
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-medium">{artwork.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {(artwork as { gallery_categories?: { name: string } }).gallery_categories?.name ?? "미분류"}
                  </p>
                  <div className="mt-2 flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(artwork)}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 hover:text-destructive"
                      onClick={() => deleteArtwork.mutate(artwork.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center text-muted-foreground">
            <p>아직 등록된 작품이 없습니다</p>
          </div>
        )}
      </div>
      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent
          className="max-h-[90vh] max-w-2xl overflow-y-auto"
          onEscapeKeyDown={() => setDetailDialogOpen(false)}
          onInteractOutside={() => setDetailDialogOpen(false)}
          aria-describedby="detail-dialog-desc"
        >
          <DialogHeader>
            <DialogTitle id="detail-dialog-title" className="font-serif text-xl font-light">
              작품 상세
            </DialogTitle>
            <DialogDescription id="detail-dialog-desc">
              작품의 상세 정보를 확인합니다
            </DialogDescription>
          </DialogHeader>
          {selectedArtwork && (
            <div
              ref={detailContentRef}
              tabIndex={-1}
              role="document"
              aria-labelledby="detail-dialog-title"
              aria-describedby="detail-dialog-desc"
              className="space-y-6 outline-none"
            >
              <div className="relative overflow-hidden rounded-md bg-warm/30">
                <img
                  src={selectedArtwork.image_url}
                  alt={selectedArtwork.title}
                  className="h-auto w-full object-contain"
                />
                {selectedArtwork.is_sold_out && (
                  <img
                    src={soldOutStamp}
                    alt="Sold Out"
                    className="pointer-events-none absolute left-1/2 top-1/2 w-1/2 max-w-[280px] -translate-x-1/2 -translate-y-1/2 -rotate-12 select-none opacity-90 drop-shadow-lg"
                  />
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl font-light">{selectedArtwork.title}</h2>
                    {selectedArtwork.artist && (
                      <p className="mt-1 text-sm text-muted-foreground">{selectedArtwork.artist}</p>
                    )}
                  </div>
                  {selectedArtwork.is_sold_out ? (
                    <Badge variant="destructive">Sold Out</Badge>
                  ) : (
                    <Badge variant="secondary">구매 가능</Badge>
                  )}
                </div>

                {selectedArtwork.description && (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                    {selectedArtwork.description}
                  </p>
                )}

                <dl className="space-y-2 border-t border-border/50 pt-4 text-sm">
                  {selectedArtwork.medium && (
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">재료</dt>
                      <dd>{selectedArtwork.medium}</dd>
                    </div>
                  )}
                  {selectedArtwork.dimensions && (
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">크기</dt>
                      <dd>{selectedArtwork.dimensions}</dd>
                    </div>
                  )}
                  {selectedArtwork.year && (
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">연도</dt>
                      <dd>{selectedArtwork.year}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">카테고리</dt>
                    <dd>{selectedArtwork.gallery_categories?.name ?? "미분류"}</dd>
                  </div>
                  {selectedArtwork.created_at && (
                    <div className="flex justify-between">
                      <dt className="text-muted-foreground">등록일</dt>
                      <dd>{new Date(selectedArtwork.created_at).toLocaleDateString("ko-KR")}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="flex justify-end gap-2 border-t border-border/50 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setDetailDialogOpen(false)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setDetailDialogOpen(false);
                    }
                  }}
                >
                  닫기
                </Button>
                <Button
                  onClick={() => {
                    setDetailDialogOpen(false);
                    openEdit(selectedArtwork);
                  }}
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  수정
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminGallery;
