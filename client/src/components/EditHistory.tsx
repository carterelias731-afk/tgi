import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import type { Edit } from "../../../drizzle/schema";

interface EditHistoryProps {
  edits: Edit[];
  onSelectEdit: (edit: Edit) => void;
}

export function EditHistory({ edits, onSelectEdit }: EditHistoryProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (edits.length === 0) {
    return null;
  }

  return (
    <Card className="p-6 border-border/50">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between hover:opacity-80 transition-opacity"
      >
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          Edit History ({edits.length})
        </h3>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {isExpanded && (
        <div className="mt-4 space-y-3 max-h-64 overflow-y-auto">
          {edits.map((edit, index) => (
            <Button
              key={edit.id}
              variant="outline"
              className="w-full justify-start text-left h-auto py-2 px-3"
              onClick={() => onSelectEdit(edit)}
            >
              <div className="flex-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Edit #{edits.length - index}
                </p>
                <p className="text-sm text-foreground line-clamp-2 mt-1">
                  {edit.prompt}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(edit.createdAt).toLocaleString()}
                </p>
              </div>
            </Button>
          ))}
        </div>
      )}
    </Card>
  );
}
