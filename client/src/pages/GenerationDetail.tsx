import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, ArrowLeft, Download, Trash2, Sparkles, Edit2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation, useRoute } from "wouter";
import { toast } from "sonner";
import { useState } from "react";
import { GenerationDetailSkeleton } from "@/components/GallerySkeleton";
import { EditImageModal } from "@/components/EditImageModal";
import { EditHistory } from "@/components/EditHistory";
import type { Edit } from "../../../drizzle/schema";

export default function GenerationDetail() {
  const { user, loading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [match, params] = useRoute("/generation/:id");
  const [isDeleting, setIsDeleting] = useState(false);

  const generationId = params?.id ? parseInt(params.id, 10) : null;

  const getQuery = trpc.generations.getById.useQuery(
    { id: generationId || 0 },
    { enabled: !!user && !!generationId }
  );

  const editsQuery = trpc.edits.list.useQuery(
    { generationId: generationId || 0 },
    { enabled: !!user && !!generationId }
  );

  const deleteMutation = trpc.generations.delete.useMutation();
  const editMutation = trpc.edits.edit.useMutation();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEdit, setSelectedEdit] = useState<Edit | null>(null);

  if (authLoading || !match) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    navigate("/");
    return null;
  }

  if (getQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="container py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <h1 className="text-xl font-semibold text-foreground">AI Image Generator</h1>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/")}
              className="gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
          </div>
        </header>
        <main className="container py-12">
          <GenerationDetailSkeleton />
        </main>
      </div>
    );
  }

  if (getQuery.isError || !getQuery.data) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Image not found</p>
        <Button onClick={() => navigate("/")} variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Gallery
        </Button>
      </div>
    );
  }

  const generation = getQuery.data;
  const edits = editsQuery.data || [];
  const displayedImage = selectedEdit || generation;

  const handleDownload = async () => {
    try {
      const response = await fetch(generation.imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `generated-${generation.id}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Image downloaded successfully!");
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download image");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this image?")) {
      return;
    }

    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync({ id: generation.id });
      toast.success("Image deleted successfully");
      navigate("/");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete image");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <h1 className="text-xl font-semibold text-foreground">AI Image Generator</h1>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-12">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Image */}
            <div className="lg:col-span-2">
              <Card className="overflow-hidden border-border/50 shadow-lg">
                <div className="aspect-square bg-secondary/50">
                  <img
                    src={displayedImage.imageUrl}
                    alt={displayedImage.prompt}
                    className="w-full h-full object-cover"
                  />
                </div>
              </Card>
            </div>

            {/* Details */}
            <div className="space-y-6">
              <Card className="p-6 border-border/50">
                <div className="space-y-4">
                  <div>
                    <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      {selectedEdit ? "Edit Prompt" : "Prompt"}
                    </h2>
                    <p className="text-foreground leading-relaxed">
                      {displayedImage.prompt}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-border">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Created
                    </h3>
                    <p className="text-sm text-foreground">
                      {new Date(generation.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-border">
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      ID
                    </h3>
                    <p className="text-xs text-muted-foreground font-mono break-all">
                      {generation.id}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Actions */}
              <div className="space-y-3">
                <Button
                  onClick={() => setIsEditModalOpen(true)}
                  size="lg"
                  className="w-full gap-2"
                  variant="secondary"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Image
                </Button>
                <Button
                  onClick={handleDownload}
                  size="lg"
                  className="w-full gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download Image
                </Button>
                <Button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  variant="destructive"
                  size="lg"
                  className="w-full gap-2"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Delete Image
                    </>
                  )}
                </Button>
              </div>

              {/* Edit History */}
              {edits.length > 0 && (
                <EditHistory
                  edits={edits}
                  onSelectEdit={(edit) => setSelectedEdit(edit)}
                />
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Edit Modal */}
      <EditImageModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={async (prompt) => {
          try {
            const edit = await editMutation.mutateAsync({
              generationId: generation.id,
              prompt,
            });
            setSelectedEdit(edit);
            await editsQuery.refetch();
            setIsEditModalOpen(false);
            toast.success("Image edited successfully!");
          } catch (error) {
            console.error("Edit error:", error);
            toast.error("Failed to edit image. Please try again.");
          }
        }}
        isLoading={editMutation.isPending}
      />
    </div>
  );
}
