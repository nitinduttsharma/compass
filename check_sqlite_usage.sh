#!/bin/bash
# Compass SQLite 100% Verification
# Check if all data operations use SQLite, not localStorage

cd ~/dedicated/nds/compass

echo "🔍 SQLITE 100% VERIFICATION"
echo "==========================="
echo ""

# 1. CHECK DATABASE FILE EXISTS AND SIZE
echo "1️⃣ DATABASE FILE:"
echo "----------------"
if [ -f "src-tauri/compass.db" ]; then
    ls -lh src-tauri/compass.db
    echo "✅ Database file exists"
else
    echo "❌ Database file NOT found!"
fi
echo ""

# 2. CHECK TABLES
echo "2️⃣ DATABASE TABLES:"
echo "------------------"
sqlite3 src-tauri/compass.db ".tables"
echo ""

# 3. CHECK RECORD COUNTS
echo "3️⃣ RECORD COUNTS IN SQLITE:"
echo "--------------------------"
echo "Evidence: $(sqlite3 src-tauri/compass.db 'SELECT COUNT(*) FROM evidence;' 2>/dev/null || echo 'ERROR')"
echo "People: $(sqlite3 src-tauri/compass.db 'SELECT COUNT(*) FROM people;' 2>/dev/null || echo 'ERROR')"
echo "Actions: $(sqlite3 src-tauri/compass.db 'SELECT COUNT(*) FROM actions;' 2>/dev/null || echo 'ERROR')"
echo "Projects: $(sqlite3 src-tauri/compass.db 'SELECT COUNT(*) FROM projects;' 2>/dev/null || echo 'ERROR')"
echo "AI Prompts: $(sqlite3 src-tauri/compass.db 'SELECT COUNT(*) FROM ai_prompts;' 2>/dev/null || echo 'ERROR')"
echo "OneNote Docs: $(sqlite3 src-tauri/compass.db 'SELECT COUNT(*) FROM onenote_documents;' 2>/dev/null || echo 'ERROR')"
echo "Relationship Scores: $(sqlite3 src-tauri/compass.db 'SELECT COUNT(*) FROM relationship_scores;' 2>/dev/null || echo 'ERROR')"
echo "Settings: $(sqlite3 src-tauri/compass.db 'SELECT COUNT(*) FROM settings;' 2>/dev/null || echo 'ERROR')"
echo ""

# 4. CHECK LOCALSTORAGE USAGE IN DATAMANAGER
echo "4️⃣ LOCALSTORAGE IN DATAMANAGER.TS:"
echo "----------------------------------"
echo "Total localStorage references: $(grep -c "localStorage" src/services/dataManager.ts 2>/dev/null || echo '0')"
echo ""
echo "Breakdown:"
grep -n "localStorage" src/services/dataManager.ts 2>/dev/null | head -20
echo ""

# 5. CHECK LOCALSTORAGE IN COMPONENTS
echo "5️⃣ LOCALSTORAGE IN COMPONENTS:"
echo "------------------------------"
echo "Components using localStorage:"
grep -r "localStorage" src/components --include="*.tsx" -l | grep -v "layoutPreferences" | wc -l | xargs echo "   Count:"
grep -r "localStorage" src/components --include="*.tsx" -l | grep -v "layoutPreferences"
echo ""

# 6. CHECK LOCALSTORAGE IN SERVICES
echo "6️⃣ LOCALSTORAGE IN SERVICES:"
echo "---------------------------"
echo "Services using localStorage (excluding intentional):"
for service in src/services/*.ts; do
    if [ -f "$service" ]; then
        count=$(grep -c "localStorage" "$service" 2>/dev/null || echo 0)
        if [ "$count" -gt "0" ]; then
            echo "   $(basename $service): $count references"
        fi
    fi
done
echo ""

# 7. CHECK FOR HYBRID STORAGE PATTERN
echo "7️⃣ HYBRID STORAGE PATTERN:"
echo "-------------------------"
echo "Looking for 'loadAll()' localStorage fallback..."
grep -n "compass-data-v1" src/services/dataManager.ts | head -5
echo ""

# 8. VERIFY CRUD OPERATIONS
echo "8️⃣ CRUD OPERATIONS:"
echo "------------------"
echo "Checking if CRUD uses SQL..."
echo "   addEvidence: $(grep -A 5 "async addEvidence" src/services/dataManager.ts | grep -c "INSERT INTO")"
echo "   getAllEvidence: $(grep -A 5 "async getAllEvidence" src/services/dataManager.ts | grep -c "SELECT")"
echo "   updateEvidence: $(grep -A 5 "async updateEvidence" src/services/dataManager.ts | grep -c "UPDATE")"
echo "   deleteEvidence: $(grep -A 5 "async deleteEvidence" src/services/dataManager.ts | grep -c "DELETE")"
echo ""

# 9. CHECK INITIALIZATION
echo "9️⃣ INITIALIZATION:"
echo "-----------------"
echo "Database initialization calls:"
grep -n "initializeDatabase\|Database\.load" src/services/dataManager.ts | head -5
echo ""

# 10. INTENTIONAL LOCALSTORAGE (OK TO KEEP)
echo "🔟 INTENTIONAL LOCALSTORAGE (Not Database Data):"
echo "-----------------------------------------------"
echo "✅ layoutPreferences: $(grep -r "layoutPreferences" src --include="*.ts" -l | wc -l) files"
echo "✅ theme settings: $(grep -r "theme-" src --include="*.tsx" --include="*.ts" | wc -l) references"
echo "✅ gitlab-token: $(grep -r "gitlab-token" src --include="*.ts" | wc -l) references"
echo ""

# 11. MIGRATION STATUS
echo "1️⃣1️⃣ MIGRATION STATUS:"
echo "--------------------"
sqlite3 src-tauri/compass.db "SELECT * FROM migrations;" 2>/dev/null || echo "No migrations table"
echo ""

# 12. CACHE SYNC STATUS
echo "1️⃣2️⃣ CACHE SYNC:"
echo "---------------"
echo "Checking for cache sync calls..."
grep -n "syncCacheFromDatabase\|Cache synced" src/services/dataManager.ts | head -10
echo ""

echo "================================"
echo "✅ VERIFICATION COMPLETE"
echo "================================"
echo ""
echo "🎯 INTERPRETATION GUIDE:"
echo "-----------------------"
echo "✅ GOOD: All CRUD operations use SQL (INSERT/SELECT/UPDATE/DELETE)"
echo "✅ GOOD: Database has >0 records in main tables"
echo "✅ GOOD: layoutPreferences uses localStorage (UI state, not data)"
echo "⚠️  CONCERN: If components have localStorage calls for data"
echo "❌ BAD: If CRUD operations still use compass-data-v1 localStorage"
echo ""
echo "📊 NEXT STEPS:"
echo "1. Review localStorage usage above"
echo "2. Identify any data operations still using localStorage"
echo "3. Migrate to SQLite if needed"
echo "4. Ship v2.0.8 when 100% SQLite verified"
echo ""
