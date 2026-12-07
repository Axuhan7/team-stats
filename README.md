# 团队统计 · 下载与查看

Mobile-friendly static page for downloading `team-stats.xlsx` / UTF-8 BOM CSVs and viewing sample stats (date + leader + hierarchy counts, auto percentages, effective-success bars).

## Local preview

```bash
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/
```

## Files

- `index.html` / `styles.css` / `app.js` — UI
- `data/team-stats.xlsx` — full workbook download
- `data/team-stats-每日录入.csv` / `data/team-stats-汇总对比.csv` — UTF-8 BOM CSVs
