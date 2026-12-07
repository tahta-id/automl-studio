import Link from "next/link";
import type { Metadata } from "next";
import { Callout, ContentPage, DocList, DocSection } from "@/components/content-page";
import { canonicalUrlWithSlash, CONTACT_EMAIL, SITE_REPO_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Kontribusi + license status",
  description:
    "Cara mengajukan bug, fitur, docs, test, aksesibilitas, privasi + improvements; license status repo AutoML Studio.",
  alternates: { canonical: canonicalUrlWithSlash("/contributing") },
};

export default function ContributingPage() {
  return (
    <ContentPage
      title="Kontribusi + license status"
      description="Bantu perbaiki website + AutoML Studio dengan bug report, docs, test, accessibility, reproducibility + design improvement."
      eyebrow="Open collaboration"
    >
      <DocSection title="Repository + kontak">
        <p>
          Repository publik: <a href={SITE_REPO_URL} rel="noreferrer">{SITE_REPO_URL}</a>. Pertanyaan + bug non-sensitif dapat
          diajukan ke issue repository. Kontak email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> perlu diverifikasi.
        </p>
        <p>Jangan mengirim secret, data sensitif, screenshot sensitif, atau dataset pengguna pada issue + email.</p>
      </DocSection>

      <DocSection title="Cara berkontribusi">
        <DocList
          items={[
            "Reproduce issue pada commit + browser + OS + environment + versi; sediakan contoh data sintetis minimal.",
            "Periksa issue + PR existing; satu perubahan focused + scope; jangan rewrite shared history.",
            "Fork + branch; jalankan npm ci + npm run typecheck + npm run build + test relevan.",
            "Test keyboard + responsive + dark/light + reduced-motion + screen reader untuk UI; test generated code + PDF + ekspor bila relevan.",
            "Update docs + changelog + privacy + tests; jangan membuat klaim tanpa verifikasi.",
            "PR menjelaskan perubahan + motivasi + testing + screenshot sintetis + risk + batas; jangan hidden changes.",
          ]}
        />
        <pre><code>{`npm ci
npm run typecheck
npm run build
npm run test:core

# Optional E2E: Chrome + playwright-core + built app
npm run serve
# lihat README untuk script E2E`}</code></pre>
      </DocSection>

      <DocSection id="license" title="License status">
        <Callout title="Perlu pilihan pemilik repo" tone="warning">
          Pemeriksaan pada commit ini tidak menemukan <code>LICENSE</code>, <code>COPYING</code>, atau <code>NOTICE</code> di root repo. <code>package.json</code> memiliki
          <code>private: true</code>, yang hanya mencegah publish package, bukan berarti kode ditutup. Tetapi klaim open source tidak sama
          dengan izin penggunaan + kontribusi sampai pemilik memilih license.
        </Callout>
        <p>Pilihan umum harus ditentukan pemilik, bukan diasumsikan:</p>
        <DocList
          items={[
            "MIT: permissive singkat + copyright + permission notice; tetap perlu license + notice.",
            "Apache-2.0: permissive + patent grant + notice requirements; cocok banyak proyek.",
            "GPL/AGPL: copyleft ketat; perlu analisis kompatibilitas + source obligations.",
            "Source-available/proprietary: repo dapat dibaca tetapi tidak otomatis boleh diubah/redistribusi.",
          ]}
        />
        <p>
          Setelah pemilik memilih, tambahkan <code>LICENSE</code>, <code>package.json.license</code>, license badge + link di footer + README,
          verifikasi kompatibilitas dependency + contributor agreement/CLA jika diperlukan + copyright. Sebelum itu website
          menggunakan label <strong>Repository GitHub + License status + kontribusi</strong>, bukan klaim <strong>Open source</strong>
          tanpa izin. Kontribusi tidak boleh diasumsikan berarti pemilik memberi license baru.
        </p>
      </DocSection>

      <DocSection title="Keamanan + privasi + Code of Conduct">
        <p>
          Jangan report kerentanan ke public issue. Kembangkan SECURITY.md, kanal privat + responsible disclosure + contact terverifikasi.
          Tambahkan Code of Conduct + scope + enforcement. Lihat <Link href="/privacy">privasi + keamanan</Link>.
        </p>
      </DocSection>

      <DocSection title="Roadmap">
        <p>
          Kontribusi baik mempertahankan scope + value. Kandidat roadmap: accessibility test + Lighthouse + Playwright, docs i18n,
          model evaluation checklist, generated code test, data quality, responsive screenshot, privacy review, reproducibility
          versioning, model registry/export improvements. Ini saran, bukan fitur sudah dirilis.
        </p>
      </DocSection>
    </ContentPage>
  );
}
