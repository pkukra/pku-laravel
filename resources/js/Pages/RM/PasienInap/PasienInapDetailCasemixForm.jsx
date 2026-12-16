import React, { useState } from "react";
import { Card, Col, Row, Button, Typography, notification } from "antd";
import { EditOutlined } from "@ant-design/icons";
import axios from "axios";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

// Sama dengan kolom di Casemix/RanapMonit/RanapMonitList.jsx.
// roles: role yang boleh mengisi kolom tersebut.
const CASEMIX_FIELDS = [
    {
        key: "KONFIRMASI_KODER",
        label: "Konfirmasi Koder",
        roles: ["koder"],
    },
    {
        key: "HASIL_PENUNJANG_ABNORMAL",
        label: "Hasil Penunjang Abnormal",
        roles: ["perawat", "spv_bangsal"],
    },
    {
        key: "REKOMENDASI_DOKTER_BANGSAL",
        label: "Rekomendasi Dokter Bangsal",
        roles: ["dokter"],
    },
    {
        key: "FOLLOW_UP_SPV_BANGSAL",
        label: "Follow Up SPV Bangsal",
        roles: ["spv_bangsal"],
    },
    {
        key: "FOLLOW_UP_MPP",
        label: "Follow Up MPP",
        roles: ["mpp"],
    },
];

function CasemixField({ field, value, canEdit, kodeReg, onSaved }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value || "");
    const [saving, setSaving] = useState(false);

    const handleSave = () => {
        if (draft?.length > 1000) {
            return notification.error({
                placement: "bottomRight",
                message: "Maksimal karakter 1000",
            });
        }
        setSaving(true);
        axios
            .post(
                route("casemix.ranap-monit.update_monit_row", {
                    kode_reg: kodeReg,
                }),
                { key: field.key, data: draft }
            )
            .then(() => {
                notification.success({
                    placement: "bottomRight",
                    message: "Sukses",
                    description: "Data berhasil disimpan",
                });
                setEditing(false);
                onSaved();
            })
            .catch((error) =>
                notification.error({
                    placement: "bottomRight",
                    message: "Gagal Memperbarui Data",
                    description: error.response?.data?.message,
                })
            )
            .finally(() => setSaving(false));
    };

    return (
        <Card
            size="small"
            title={field.label}
            extra={
                canEdit &&
                !editing && (
                    <Button
                        type="primary"
                        icon={<EditOutlined />}
                        onClick={() => {
                            setDraft(value || "");
                            setEditing(true);
                        }}
                    >
                        Isi / Ubah
                    </Button>
                )
            }
        >
            {editing ? (
                <>
                    <ReactQuill
                        theme="snow"
                        value={draft}
                        onChange={setDraft}
                    />
                    <div style={{ marginTop: 8, textAlign: "right" }}>
                        <Button
                            size="small"
                            onClick={() => setEditing(false)}
                            disabled={saving}
                            style={{ marginRight: 8 }}
                        >
                            Batal
                        </Button>
                        <Button
                            size="small"
                            type="primary"
                            loading={saving}
                            onClick={handleSave}
                        >
                            Simpan
                        </Button>
                    </div>
                </>
            ) : value ? (
                <div dangerouslySetInnerHTML={{ __html: value }} />
            ) : (
                <Typography.Text type="secondary">Belum diisi</Typography.Text>
            )}
        </Card>
    );
}

// --- Ringkasan (read-only), logika sama dengan RanapMonitList.jsx ---
const naikKelasSanitize = (naik_kelas) => {
    if (!naik_kelas || typeof naik_kelas !== "string") return null;
    if (naik_kelas === "-- Pilih --") return null;
    const match = naik_kelas.match(/^(\d+)\.\s*(.+)$/);
    if (!match) return null;
    const mapping = { 1: "1", 2: "vip", 3: "1", 4: "2" };
    return mapping[match[1]] || null;
};

const perkiraanKlaimOf = (pasien) => {
    const kelas = naikKelasSanitize(pasien?.RAWAT_NAIK);
    if (!kelas) return pasien?.FTTARIPINACBG ?? null;
    if (kelas == 1) return pasien?.FTTARIPINACBG1 ?? null;
    if (kelas == 2) return pasien?.FTTARIPINACBG2 ?? null;
    if (kelas == "vip") return pasien?.FTTARIPINACBG1 ?? null;
    return null;
};

function RingkasanCard({ title, children }) {
    return (
        <Card size="small" title={title}>
            {children}
        </Card>
    );
}

function RingkasanKodeDiagnosa({ pasien }) {
    const diagnosa = pasien?.DIAGNOSA_LENGKAP || [];
    const tindakan = pasien?.TINDAKAN_LENGKAP || [];
    const renderCode = (item, idx, total, prefix) => (
        <span
            key={`${prefix}-${idx}`}
            style={{ color: item.is_code_warning ? "red" : "inherit" }}
        >
            {`${item.code}${item.is_code_warning ? " (rawan pending)" : ""}`}
            {idx < total - 1 ? ", " : ""}
        </span>
    );
    return (
        <RingkasanCard title="Kemungkinan Kode Diagnosa & Prosedur">
            {diagnosa.length === 0 && tindakan.length === 0 && (
                <Typography.Text type="secondary">-</Typography.Text>
            )}
            {diagnosa.map((item, idx) =>
                renderCode(item, idx, diagnosa.length, "diag")
            )}
            {tindakan.length > 0 && (
                <>
                    <hr />
                    {tindakan.map((item, idx) =>
                        renderCode(item, idx, tindakan.length, "proc")
                    )}
                </>
            )}
        </RingkasanCard>
    );
}

function RingkasanAlert({ pasien }) {
    const alerts = pasien?.ALERTS || [];
    return (
        <RingkasanCard title="Alert Kode Diagnosa & Prosedur">
            {alerts.length === 0 ? (
                <Typography.Text type="secondary">-</Typography.Text>
            ) : (
                <ul style={{ paddingLeft: 16, margin: 0 }}>
                    {alerts.map((a, idx) => (
                        <li key={idx}>
                            <strong>{a.icd_code}</strong>{" "}
                            <span
                                dangerouslySetInnerHTML={{
                                    __html: a.description,
                                }}
                            />
                        </li>
                    ))}
                </ul>
            )}
        </RingkasanCard>
    );
}

function RingkasanKlaim({ pasien }) {
    const klaim = perkiraanKlaimOf(pasien);
    return (
        <RingkasanCard title="Perkiraan Klaim (Rp)">
            <Typography.Text strong>
                {klaim !== null && klaim !== undefined
                    ? Math.abs(klaim).toLocaleString()
                    : "-"}
            </Typography.Text>
        </RingkasanCard>
    );
}

function RingkasanBilling({ pasien }) {
    const totalBill = parseFloat(pasien?.TOTAL_BILL) || 0;
    const klaim = perkiraanKlaimOf(pasien);
    let content;
    if (klaim === null || klaim === undefined) {
        content = (
            <Typography.Text strong>
                {Math.abs(totalBill).toLocaleString()}
            </Typography.Text>
        );
    } else {
        const selisih = totalBill - klaim;
        const color = selisih > 0 ? "red" : "green";
        content = (
            <div>
                <Typography.Text strong style={{ color }}>
                    {Math.abs(totalBill).toLocaleString()}
                </Typography.Text>
                <br />
                <Typography.Text style={{ color }}>
                    {selisih >= 0
                        ? `-${selisih.toLocaleString()}`
                        : `+${Math.abs(selisih).toLocaleString()}`}
                </Typography.Text>
            </div>
        );
    }
    return <RingkasanCard title="Billing Sementara (Rp)">{content}</RingkasanCard>;
}

export default function Index({ pasien, kode_reg, role, reFetchPasien }) {
    const rolename = role?.name ?? null;

    return (
        <Card title="Form Casemix Ranap (Perawat, Dokter, SPV Bangsal, Koder, MPP)">
            <Row gutter={[8, 8]}>
                <Col span={12}>
                    <RingkasanKodeDiagnosa pasien={pasien} />
                </Col>
                <Col span={12}>
                    <RingkasanAlert pasien={pasien} />
                </Col>
                <Col span={12}>
                    <RingkasanKlaim pasien={pasien} />
                </Col>
                <Col span={12}>
                    <RingkasanBilling pasien={pasien} />
                </Col>
                {CASEMIX_FIELDS.map((field) => (
                    <Col span={12} key={field.key}>
                        <CasemixField
                            field={field}
                            value={pasien?.[field.key]}
                            canEdit={field.roles.includes(rolename)}
                            kodeReg={kode_reg}
                            onSaved={reFetchPasien}
                        />
                    </Col>
                ))}
            </Row>
        </Card>
    );
}
