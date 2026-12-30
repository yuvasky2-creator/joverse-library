import React, { useEffect } from "react";
import { Download } from "lucide-react";
import qris from "@/assets/qris-joverse.jpg";
import { PageHead } from "@/components/Layout";
import { OrderLink } from "@/components/OrderLink";
import { PriceTable } from "@/components/PriceTable";
import { usePageMeta } from "@/lib/router";
import { useServices } from "@/lib/services";

const PAYMENT_TEMPLATE =
  "[KONFIRMASI PEMBAYARAN QRIS - JOVERSE STUDIO]\nLayanan: \nNominal transfer: \nBukti transfer terlampir di ticket ini.";

export const Pricing: React.FC = () => {
  usePageMeta(
    "Pricelist Jasa Map Roblox | Joverse Studio",
    "Harga jasa pembuatan map Roblox: hangout, ekspedisi, obstacle, obby tower, horor, club, detailing, dan optimasi. Bayar lewat QRIS."
  );
  const services = useServices();

  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <>
      <PageHead title="Pricelist">
        Harga akhir mengikuti ukuran map, jumlah checkpoint, sistem, dan aset yang dipakai. Pilih layanan untuk melihat
        isinya.
      </PageHead>
      <div className="wrap">
        <PriceTable services={services} />
      </div>

      <section className="section">
        <div className="wrap grid items-center gap-10 rounded-3xl border border-line bg-surface p-6 md:grid-cols-[1fr_auto] md:gap-16 md:p-12">
          <div>
            <h2 className="h2">Bayar lewat QRIS</h2>
            <p className="mt-4 max-w-[52ch] text-lg text-mid">
              Transfer setelah harga disepakati di ticket. Pastikan nama penerima yang muncul adalah{" "}
              <strong className="text-text">Joverse Studio Developmen</strong>, lalu kirim bukti transfer di ticket yang
              sama.
            </p>
            <p className="mt-4 max-w-[52ch] text-mid">
              Bisa dari GoPay, DANA, OVO, ShopeePay, BCA, Mandiri, BNI, BRI, dan aplikasi lain yang mendukung QRIS.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <OrderLink template={PAYMENT_TEMPLATE}>Konfirmasi di Discord</OrderLink>
              <a href={qris} download="qris-joverse-studio.jpg" className="btn btn-line">
                <Download className="h-5 w-5" aria-hidden="true" /> Simpan QRIS
              </a>
            </div>
          </div>
          <img src={qris} alt="Kode QRIS Joverse Studio" width={450} height={450} loading="lazy" className="w-full max-w-[20rem] justify-self-center rounded-2xl bg-white p-3" />
        </div>
      </section>
    </>
  );
};
