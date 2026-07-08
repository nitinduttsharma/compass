#!/bin/bash
# Check if feature directories are actually used

cd ~/dedicated/nds/compass

echo "🔍 FEATURE USAGE AUDIT"
echo "====================="
echo ""

# 1. CANVAS MODE
echo "1️⃣ CANVAS MODE (src/components/canvas/):"
grep -r "CanvasGrid\|CanvasModeToggle\|FloatingDock\|FloatingPanel" src --include="*.tsx" --include="*.ts" | grep -v "canvas/" | wc -l | xargs echo "   Imports found:"
echo ""

# 2. ULTIMATE COMPONENTS
echo "2️⃣ ULTIMATE (CommandPalette, CommandZone, InspectorPanel):"
grep -r "CommandPalette\|CommandZone\|InspectorPanel" src --include="*.tsx" --include="*.ts" | grep -v "ultimate/" | wc -l | xargs echo "   Imports found:"
echo ""

# 3. CONTEXTUAL TOOLBAR
echo "3️⃣ CONTEXTUAL TOOLBAR:"
grep -r "CardActionBar\|ContextMenu\|HoverActionBar\|SelectionToolbar" src --include="*.tsx" --include="*.ts" | grep -v "contextual-toolbar/" | wc -l | xargs echo "   Imports found:"
echo ""

# 4. HOVER PREVIEW
echo "4️⃣ HOVER PREVIEW:"
grep -r "HoverableCard\|HoverPreview\|PreviewCard" src --include="*.tsx" --include="*.ts" | grep -v "hover-preview/" | wc -l | xargs echo "   Imports found:"
echo ""

# 5. SPLIT VIEW
echo "5️⃣ SPLIT VIEW:"
grep -r "SplitView\|SplitHandle" src --include="*.tsx" --include="*.ts" | grep -v "split-view/" | wc -l | xargs echo "   Imports found:"
echo ""

# 6. WORKSPACE
echo "6️⃣ WORKSPACE:"
grep -r "WorkspaceSwitcher" src --include="*.tsx" --include="*.ts" | grep -v "workspace/" | wc -l | xargs echo "   Imports found:"
echo ""

# 7. UNUSED INDIVIDUAL COMPONENTS
echo "7️⃣ INDIVIDUAL COMPONENTS:"
echo "   OneNoteHistory: $(grep -r "OneNoteHistory" src --include="*.tsx" --include="*.ts" | grep -v "OneNoteHistory.tsx" | wc -l) imports"
echo "   PromptSelector: $(grep -r "PromptSelector" src --include="*.tsx" --include="*.ts" | grep -v "PromptSelector.tsx" | wc -l) imports"
echo "   Toast (standalone): $(grep -r "from.*Toast\|import.*Toast" src --include="*.tsx" --include="*.ts" | grep -v "AnimatedToast\|Toast.tsx" | wc -l) imports"
echo ""

# 8. UNUSED SERVICES
echo "8️⃣ SERVICES:"
echo "   googleDocsService: $(grep -r "googleDocsService" src --include="*.tsx" --include="*.ts" | wc -l) imports"
echo "   historicalImporter: $(grep -r "historicalImporter" src --include="*.tsx" --include="*.ts" | wc -l) imports"
echo "   initializeData: $(grep -r "initializeData" src --include="*.tsx" --include="*.ts" | wc -l) imports"
echo "   tauriStorage: $(grep -r "tauriStorage" src --include="*.tsx" --include="*.ts" | wc -l) imports"
echo "   workspace-manager: $(grep -r "workspace-manager" src --include="*.tsx" --include="*.ts" | wc -l) imports"
echo ""

# 9. UNUSED HOOKS
echo "9️⃣ HOOKS:"
for hook in src/hooks/*.ts; do
    hookname=$(basename "$hook" .ts)
    count=$(grep -r "$hookname" src --include="*.tsx" --include="*.ts" | grep -v "$hook" | wc -l)
    if [ "$count" -eq "0" ]; then
        echo "   ⚠️  Unused: $hookname"
    fi
done
echo ""

echo "✅ AUDIT COMPLETE"
echo ""
echo "💡 If any feature shows 0 imports, it can be deleted!"
