# Security policy

## Supported versions

Sampai versi + support window resmi ditentukan, periksa commit `main` + release terbaru. Jangan asumsikan versi lama menerima patch.

## Reporting vulnerabilities

Jangan buka public issue untuk kerentanan. Gunakan GitHub private vulnerability reporting/Security Advisory pada repository jika aktif, atau kirim detail minimal ke **alamat private yang diverifikasi pemilik** (placeholder `halo@automl.studio` perlu verifikasi). Jangan kirim secret/data sensitif.

Sertakan:

- komponen + version/commit + browser/OS;
- dampak + reproducibility + expected/actual;
- proof-of-concept sintetis;
- saran mitigasi opsional;
- kontak untuk follow-up.

Berikan waktu triage + koordinasi disclosure. Policy ini template; pemilik perlu menyediakan kanal + SLA + kontak terverifikasi sebelum production.

## Security considerations

- `joblib.load` hanya artifact trusted; model export harus di-review.
- Dataset local processing mengurangi server exposure tetapi perangkat + exported artifact + generated code tetap perlu keamanan.
- Runtime + packages dari CDN perlu verification + pinning + supply-chain review untuk deployment production.
- Jangan commit `.env*`, secret, key, token, sensitive logs + data.
