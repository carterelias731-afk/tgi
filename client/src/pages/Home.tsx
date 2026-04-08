import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Sparkles, LogOut } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { GallerySkeleton } from "@/components/GallerySkeleton";

export default function Home() {
  const { user, loading: authLoading, logout } = useAuth();
  const [, navigate] = useLocation();
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const generateMutation = trpc.generations.generate.useMutation();
  const listQuery = trpc.generations.list.useQuery(undefined, {
    enabled: !!user,
  });

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    setIsGenerating(true);
    try {
      await generateMutation.mutateAsync({ prompt: prompt.trim() });
      setPrompt("");
      await listQuery.refetch();
      toast.success("Image generated successfully!");
    } catch (error) {
      console.error("Generation error:", error);
      toast.error("Failed to generate image. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out successfully");
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-secondary flex flex-col items-center justify-center px-4">
        <div className="max-w-md text-center space-y-8">
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl font-bold text-foreground">AI Image Generator</h1>
            <p className="text-lg text-muted-foreground">
              Transform your imagination into stunning visuals with AI-powered image generation
            </p>
          </div>

          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Sign in to start creating beautiful images from text prompts
            </p>
            <a href={getLoginUrl()}>
              <Button size="lg" className="w-full">
                Sign in with Manus
              </Button>
            </a>
          </div>

          <div className="pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Your generations are private and securely stored
            </p>
          </div>
        </div>
      </div>
    );
  }

  const generations = listQuery.data || [];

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
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user.name || user.email}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="gap-2"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-12">
        {/* Input Section */}
        <div className="max-w-2xl mx-auto mb-16">
          <Card className="p-8 shadow-lg border-border/50">
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-foreground mb-2">
                  Create an Image
                </h2>
                <p className="text-muted-foreground">
                  Describe what you'd like to see, and our AI will bring it to life
                </p>
              </div>

              <div className="space-y-3">
                <Input
                  placeholder="A serene mountain landscape at sunset with golden light..."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !isGenerating) {
                      handleGenerate();
                    }
                  }}
                  disabled={isGenerating}
                  className="h-12 text-base"
                />
                <Button
                  onClick={handleGenerate}
                  disabled={isGenerating || !prompt.trim()}
                  size="lg"
                  className="w-full gap-2"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate Image
                    </>
                  )}
                </Button>
              </div>

              {isGenerating && (
                <div className="p-4 bg-secondary/50 rounded-lg border border-border/50">
                  <p className="text-sm text-muted-foreground text-center">
                    Creating your image... This may take a moment
                  </p>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Gallery Section */}
        <div className="space-y-8">
          <div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">
              Your Generations
            </h2>
            <p className="text-muted-foreground">
              {generations.length === 0
                ? "Start by creating your first image above"
                : `You have ${generations.length} generated image${generations.length !== 1 ? "s" : ""}`}
            </p>
          </div>

          {listQuery.isLoading ? (
            <GallerySkeleton />
          ) : generations.length === 0 ? (
            <Card className="p-12 text-center border-border/50">
              <Sparkles className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground">
                No images yet. Create one to get started!
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {generations.map((generation) => (
                <Card
                  key={generation.id}
                  className="overflow-hidden hover:shadow-xl transition-shadow duration-300 cursor-pointer border-border/50 group"
                  onClick={() => navigate(`/generation/${generation.id}`)}
                >
                  <div className="aspect-square bg-secondary/50 overflow-hidden relative">
                    <img
                      src={generation.imageUrl}
                      alt={generation.prompt}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-2">
                    <p className="text-sm text-foreground line-clamp-2 font-medium">
                      {generation.prompt}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(generation.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
