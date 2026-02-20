type Row = Record<string, any>;

function rowsToCSV(rows: Row[]) {
  if (!rows.length) return "";

  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = row[h] ?? "";
          return `"${String(val).replace(/"/g, '""')}"`;
        })
        .join(",")
    ),
  ];

  return lines.join("\n");
}

/**
 * ✅ Accepts either:
 * - rows: Record<string, any>[]
 * - csvText: string
 */
export function downloadCSV(filename: string, data: Row[] | string) {
  const csvText = typeof data === "string" ? data : rowsToCSV(data);

  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}