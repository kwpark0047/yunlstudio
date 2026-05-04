import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { Save, Upload } from "lucide-react";
import { studioSectionSchema } from "@/lib/validations/admin";
interface StudioSection {
  id: string;
  section_key: string;
  title: string | null;
  content: string | null;
  image_url: string | null;
}

const AdminStudio = () => {
  const queryClient = useQueryClient();
  const [edits, setEdits] = useState<Record<string, Partial<StudioSection>>>({});
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const { data: sections, isLoading } = useQuery({
    queryKey: ["admin-studio-content"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("studio_content")
        .select("*")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const updateSection = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<StudioSection> }) => {
      const parsed = studioSectionSchema.safeParse({
        title: updates.title ?? "",
        content: updates.content ?? "",
        image_url: updates.image_url ?? "",
      });
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "입력값을 확인해주세요");
      }
      const { error } = await supabase
        .from("studio_content")
        .update({ title: updates.title, content: updates.content, image_url: updates.image_url })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-studio-content"] });
      queryClient.invalidateQueries({ queryKey: ["studio-content"] });
      toast({ title: "저장되었습니다" });
    },
    onError: (err: Error) => {
      toast({ title: err.message || "저장에 실패했습니다", variant: "destructive" });
    },
  });

  const getVal = (section: StudioSection, field: keyof StudioSection) => {
    return (edits[section.id]?.[field] ?? section[field]) as string;
  };

  const setVal = (id: string, field: string, value: string) => {
    setEdits((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const handleImageUpload = async (sectionId: string, file: File) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast({ title: "JPG, PNG, WebP, GIF 파일만 업로드 가능합니다", variant: "destructive" });
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "파일 크기는 10MB 이하여야 합니다", variant: "destructive" });
      return;
    }
    setUploading((prev) => ({ ...prev, [sectionId]: true }));
    try {
      const ext = file.name.split(".").pop();
      const filePath = `studio/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("images").upload(filePath, file);
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from("images").getPublicUrl(filePath);
      setVal(sectionId, "image_url", urlData.publicUrl);
      toast({ title: "이미지가 업로드되었습니다" });
    } catch (err) {
      console.error(err);
      toast({ title: "이미지 업로드에 실패했습니다", variant: "destructive" });
    }
    setUploading((prev) => ({ ...prev, [sectionId]: false }));
  };

  const handleSave = (section: StudioSection) => {
    const updates = edits[section.id];
    if (!updates) return;
    const merged: Partial<StudioSection> = {
      title: updates.title ?? section.title,
      content: updates.content ?? section.content,
      image_url: updates.image_url ?? section.image_url,
    };
    updateSection.mutate({ id: section.id, updates: merged });
    setEdits((prev) => {
      const next = { ...prev };
      delete next[section.id];
      return next;
    });
  };

  const sectionLabels: Record<string, string> = {
    philosophy: "철학",
    artist: "아티스트",
    space: "공간",
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-serif text-2xl font-light">스튜디오 편집</h1>
      <p className="mt-1 text-sm text-muted-foreground">스튜디오 소개 페이지 콘텐츠를 관리합니다</p>

      <div className="mt-8 space-y-8">
        {sections?.map((section) => (
          <div key={section.id} className="rounded-lg border border-border/60 p-6">
            <h3 className="font-serif text-lg font-medium">
              {sectionLabels[section.section_key] || section.section_key}
            </h3>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-sm text-muted-foreground">제목</label>
                <Input
                  value={getVal(section, "title") || ""}
                  onChange={(e) => setVal(section.id, "title", e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground">내용</label>
                <Textarea
                  value={getVal(section, "content") || ""}
                  onChange={(e) => setVal(section.id, "content", e.target.value)}
                  className="mt-1 min-h-[120px]"
                />
              </div>
              <div>
                <label className="text-sm text-muted-foreground">이미지</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  ref={(el) => { fileInputRefs.current[section.id] = el; }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(section.id, file);
                    e.target.value = "";
                  }}
                />
                <div className="mt-1">
                  {getVal(section, "image_url") ? (
                    <div className="relative aspect-video w-full max-w-md overflow-hidden rounded-md border border-border bg-muted">
                      <img src={getVal(section, "image_url")} alt="미리보기" className="h-full w-full object-cover" />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="absolute bottom-2 right-2"
                        onClick={() => fileInputRefs.current[section.id]?.click()}
                        disabled={uploading[section.id]}
                      >
                        변경
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRefs.current[section.id]?.click()}
                      disabled={uploading[section.id]}
                      className="flex w-full max-w-md flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border py-8 text-muted-foreground hover:border-primary hover:text-primary transition-colors"
                    >
                      {uploading[section.id] ? (
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      ) : (
                        <Upload className="h-6 w-6" />
                      )}
                      <span className="text-sm">{uploading[section.id] ? "업로드 중..." : "이미지를 선택하세요"}</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  onClick={() => handleSave(section)}
                  disabled={!edits[section.id] || updateSection.isPending}
                >
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  저장
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminStudio;
