#!/bin/bash
API=https://english-app-api-eu3z.onrender.com/api
T=$(curl -s -X POST $API/auth/login -H 'content-type: application/json' -d '{"email":"walk.test.1210@example.com","password":"WalkPass12345"}' | jq -r '.data.token')
AUTH="authorization: Bearer $T"
JSON='content-type: application/json'

echo "== me"
curl -s -H "$AUTH" $API/auth/me | jq -c '{name:.data.user.name, level:.data.user.currentLevel, xp:.data.user.xp, admin:.data.user.isAdmin}'

echo "== levels"
curl -s -H "$AUTH" $API/levels | jq -c '[.data[] | {code, lessons:(.lessonCount // .lessons // 0), unlocked:(.unlockedCount // 0)}] | .[0:3]'

echo "== level A1 lessons"
curl -s -H "$AUTH" $API/levels/A1/lessons | jq -c '[.data.lessons[] | {id, order, status}] | .[0:4]'

echo "== lesson 1 detail"
curl -s -H "$AUTH" $API/lessons/1 | jq -c '{title:.data.lesson.titleEn, extra:(.data.lesson.contentExtraEn|length), task:.data.task.promptEn}'

echo "== task submit"
curl -s -X POST -H "$AUTH" -H "$JSON" $API/tasks/1/submit -d '{"answer":"The cat is on the mat."}' | jq -c '{status:.data.status, xp:.data.xpAwarded, feedback:(.data.feedback|.[0:120])}'

echo "== practice gapfill"
curl -s -H "$AUTH" "$API/practice/gapfill?lessonId=1" | jq -c '{source:.data.source, count:(.data.exercises|length)}'

echo "== practice submit"
curl -s -X POST -H "$AUTH" -H "$JSON" $API/practice/gapfill/submit -d '{"lessonId":1,"score":4,"total":5}' | jq -c '{xp:.data.xpAwarded}'

echo "== tutor start"
SID=$(curl -s -X POST -H "$AUTH" $API/ai/chat/start | jq -r '.data.sessionId')
echo "session: ${SID:0:8}"
curl -s -X POST -H "$AUTH" -H "$JSON" $API/ai/chat -d "{\"sessionId\":\"$SID\",\"message\":\"Hello teacher, I am learning English.\"}" | jq -c '{en:.data.reply.en[0:80], ar:(.data.reply.ar|length)}'

echo "== roleplay work mode"
curl -s -X POST -H "$AUTH" -H "$JSON" $API/roleplay/start -d '{"field":"accounting","mode":"work","goal":""}' | jq -c '{ok:(.success), error:(.error // null), sessionId:(.data.sessionId // null), aiRole:(.data.scenario.aiRoleEn // null)}'

echo "== roleplay interview mode"
curl -s -X POST -H "$AUTH" -H "$JSON" $API/roleplay/start -d '{"field":"accounting","mode":"interview","goal":""}' | jq -c '{ok:(.success), error:(.error // null), sessionId:(.data.sessionId // null)}'

echo "== vocabulary"
curl -s -X POST -H "$AUTH" -H "$JSON" $API/vocabulary -d '{"word":"ledger","translationAr":"دفتر الأستاذ","exampleSentence":"I updated the ledger."}' | jq -c '{ok:.success, word:.data.word}'
curl -s -H "$AUTH" $API/vocabulary | jq -c '{count:(.data|length)}'

echo "== daily tasks"
curl -s -H "$AUTH" $API/daily-tasks | jq -c '{count:(.data|length), first:(.data[0] // null)}' 2>/dev/null || echo "daily-tasks: no such route"

echo "== admin as learner (expect 403)"
curl -s -o /dev/null -w "admin/status:%{http_code}\n" -H "$AUTH" $API/admin/status
curl -s -o /dev/null -w "admin/videos:%{http_code}\n" -H "$AUTH" $API/admin/videos

echo "== profile update"
curl -s -X PATCH -H "$AUTH" -H "$JSON" $API/auth/me -d '{"uiLanguage":"en"}' | jq -c '{ok:.success, lang:.data.user.uiLanguage}'
