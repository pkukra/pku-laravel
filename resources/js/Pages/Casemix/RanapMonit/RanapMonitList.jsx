import React, { useState, useEffect, useRef, useCallback } from "react";
import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { Head } from "@inertiajs/react";
import {
    Table,
    Card,
    Modal,
    Input,
    Button,
    DatePicker,
    Row,
    Col,
    Select,
    Typography,
    notification,
} from "antd";
import { EditOutlined, FileSearchOutlined } from "@ant-design/icons";
import axios from "axios";
import moment from "moment";
import dayjs from "dayjs";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

import PasienMonitModalObat from "./PasienMonitModalObat";
import ModalCPPT from "./ModalCPPT";

const STATUS_OPTIONS = ["dirawat", "sudah_pulang", "semua"];
// Filter kosong saat halaman pertama kali dibuka
const DEFAULT_FILTER = {
    masuk: null, // "YYYY-MM"
    keluar: null, // "YYYY-MM"
    rm: "",
    status: null,
    bangsal: null,
    page: 1,
    per_page: 100,
};
const YEAR_MONTH_RE = /^\d{4}-\d{2}$/;

const labelStyle = { color: "#8c8c8c", marginRight: 4 };

// Lebar kolom (px). Kolom yang tidak ada di sini memakai width bawaan dari definisi kolom.
const COLUMN_WIDTHS = {
    FTNO_TRANSAKSI: 150,
    NAMAPASIEN: 170,
    DPJP: 170,
    FTTGL_TRANSAKSI: 100,
    PRWITGL_KELUAR: 100,
    TOTAL_HARI: 70,
    Rujukan: 110,
    PEMERIKSAAN_PENUNJANG: 240,
    HASIL_PENUNJANG_ABNORMAL: 240,
    PRWIKD_CUSTOMER: 180,
    RAWAT_NAIK: 100,
    DIAGNOSA_LENGKAP: 260,
    KODE_DIAGNOSA: 260,
    klaim: 130,
    TOTAL_BILL: 130,
    KONFIRMASI_KODER: 240,
    REKOMENDASI_DOKTER_BANGSAL: 240,
    FOLLOW_UP_SPV_BANGSAL: 240,
    FOLLOW_UP_MPP: 240,
};

const monitTableStyle = `
.rm-monit-table .ant-table-thead > tr > th,
.rm-monit-table .ant-table-tbody > tr > td {
    font-size: 12px;
    line-height: 18px;
    vertical-align: top;
}
.rm-monit-table .rm-html p { margin: 0; }
.rm-monit-table .rm-html ul,
.rm-monit-table .rm-html ol { margin: 0; padding-left: 16px; }
.rm-monit-table .rm-html { word-break: break-word; }
`;

/** Baca filter dari query string, supaya refresh halaman tetap menampilkan data yang sama */
const readFilterFromUrl = () => {
    const sp = new URLSearchParams(window.location.search);
    const page = parseInt(sp.get("page"), 10);
    const perPage = parseInt(sp.get("per_page"), 10);
    const masuk = sp.get("masuk");
    const keluar = sp.get("keluar");
    const status = sp.get("status");

    return {
        masuk: YEAR_MONTH_RE.test(masuk || "") ? masuk : null,
        keluar: YEAR_MONTH_RE.test(keluar || "") ? keluar : null,
        rm: sp.get("rm") || "",
        status: STATUS_OPTIONS.includes(status) ? status : null,
        bangsal: sp.get("bangsal") || null,
        page: page > 0 ? page : 1,
        per_page:
            perPage > 0 && perPage <= 500 ? perPage : DEFAULT_FILTER.per_page,
    };
};

const withoutEmpty = (obj) =>
    Object.fromEntries(
        Object.entries(obj).filter(
            ([, v]) => v !== undefined && v !== null && v !== ""
        )
    );

/** Parameter filter (nama mengikuti controller list_pasien_data) */
const toFilterParams = (f) => {
    const [year, month] = f.masuk ? f.masuk.split("-") : [];
    const [year_pulang, month_pulang] = f.keluar ? f.keluar.split("-") : [];
    return {
        year,
        month,
        year_pulang,
        month_pulang,
        status: f.status,
        nomer_rm: f.rm,
        bangsal_induk: f.bangsal,
    };
};

const writeFilterToUrl = (f) => {
    const qs = new URLSearchParams(withoutEmpty(f)).toString();
    window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${qs ? `?${qs}` : ""}`
    );
};

// Deskripsi alert dari DB berisi HTML (mis. <p>); ambil teksnya saja
const stripHtml = (html) =>
    (html || "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim();

// Daftar kode diagnosa/prosedur sebagai teks; kode rawan pending ditandai merah
const CodeList = ({ label, items }) => (
    <div>
        <span style={labelStyle}>{label}</span>
        {items.map((item, idx) => (
            <span key={`${label}-${idx}`} style={{ whiteSpace: "nowrap" }}>
                <span style={{ color: item?.is_code_warning ? "red" : undefined }}>
                    {item?.code}
                    {item?.is_code_warning ? " (rawan pending)" : ""}
                </span>
                {idx < items.length - 1 ? ", " : ""}
            </span>
        ))}
    </div>
);

export default function Index({ auth, role, bangsal }) {
    const rolename = role?.name ?? null;

    const columns = [
        {
            title: "No RM & Kode Reg",
            dataIndex: "FTNO_TRANSAKSI",
            key: "FTNO_TRANSAKSI",
            fixed: "left",
            render: (text, record) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{record?.FTKD_PASIEN}</div>
                    <div
                        style={{
                            color: "#8c8c8c",
                            fontSize: 11,
                            lineHeight: "16px",
                            marginBottom: 6,
                        }}
                    >
                        {text}
                    </div>
                    <Button
                        size="small"
                        type="primary"
                        icon={<FileSearchOutlined />}
                        href={route("rm.pasien-inap.detail", {
                            kode_reg: record?.FTNO_TRANSAKSI,
                        })}
                    >
                        Detail
                    </Button>
                </div>
            ),
        },
        {
            title: "Nama Pasien",
            dataIndex: "NAMAPASIEN",
            key: "NAMAPASIEN",
            fixed: "left",
        },
        {
            title: "DPJP",
            dataIndex: "DPJP",
            key: "DPJP",
            fixed: "left",
        },
        {
            title: "Tanggal Masuk",
            dataIndex: "FTTGL_TRANSAKSI",
            key: "FTTGL_TRANSAKSI",
            render: (text) => moment(text).format("D-M-YYYY"),
        },
        {
            title: "Tanggal Keluar",
            dataIndex: "PRWITGL_KELUAR",
            key: "PRWITGL_KELUAR",
            render: (text) => (text ? moment(text).format("D-M-YYYY") : ""),
        },
        {
            title: "Total Hari",
            key: "TOTAL_HARI",
            width: 50,
            align: "center",
            render: (_, record) => {
                const masuk = moment(record.FTTGL_TRANSAKSI);
                const keluar = record.PRWITGL_KELUAR
                    ? moment(record.PRWITGL_KELUAR)
                    : moment();

                // Calculate the difference in days and ensure at least 1 day is counted
                const totalDays = keluar.diff(masuk, "days");

                // If masuk is today, we need to add 1 to make sure it's counted as 1 day
                return totalDays > 0 ? totalDays + 1 : 1; // Ensure it's at least 1 day
            },
        },
        {
            title: "Rujukan",
            dataIndex: "Rujukan",
            key: "Rujukan",
            width: 110,
            render: (text, record) => (
                <>
                    <ModalCPPT
                        kode_reg={record?.FTNO_TRANSAKSI}
                        pasien={record}
                    />

                    <PasienMonitModalObat pasien={record} />
                </>
            ),
        },
        {
            title: "Pemeriksaan Penunjang",
            dataIndex: "PEMERIKSAAN_PENUNJANG",
            key: "PEMERIKSAAN_PENUNJANG",
            render: (text, record) => (
                <>
                    <div className="rm-html" dangerouslySetInnerHTML={{ __html: text }} />
                    {(rolename == "perawat" || rolename == "spv_bangsal") && (
                        <a
                            onClick={() => {
                                handleOpenModal({
                                    key: "PEMERIKSAAN_PENUNJANG",
                                    data_record: record,
                                    value: text,
                                });
                            }}
                        >
                            <EditOutlined />
                        </a>
                    )}
                </>
            ),
        },
        {
            title: "Hasil Penunjang Abnormal",
            dataIndex: "HASIL_PENUNJANG_ABNORMAL",
            key: "HASIL_PENUNJANG_ABNORMAL",
            render: (text, record) => (
                <>
                    <div className="rm-html" dangerouslySetInnerHTML={{ __html: text }} />
                    {(rolename == "perawat" || rolename == "spv_bangsal") && (
                        <a
                            onClick={() => {
                                handleOpenModal({
                                    key: "HASIL_PENUNJANG_ABNORMAL",
                                    data_record: record,
                                    value: text,
                                });
                            }}
                        >
                            <EditOutlined />
                        </a>
                    )}
                </>
            ),
        },
        {
            title: "Penjamin & Hak Kelas",
            dataIndex: "PRWIKD_CUSTOMER",
            key: "PRWIKD_CUSTOMER",
            render: (value, record) => {
                const cust = customerData?.find((c) => c?.CUSID === value);
                const name = cust ? cust?.NAME : value;
                const isBPJS = value === "X002" || value === "X003";
                const displayName = isBPJS ? `BPJS ${name}` : name;

                return (
                    <>
                        <span
                            style={{
                                color: isBPJS ? "green" : "inherit",
                            }}
                        >
                            {displayName}
                        </span>{" "}
                        <br />
                        {isBPJS && <span>kelas: {record?.KELAS_RAWAT}</span>}
                    </>
                );
            },
        },
        {
            title: "Naik Kelas",
            dataIndex: "RAWAT_NAIK",
            key: "RAWAT_NAIK",
            render: (text, record) => (
                <>{naikKelasSanitize(record?.RAWAT_NAIK)}</>
            ),
        },
        {
            title: "Kemungkinan Kode Diagnosa & Prosedur",
            dataIndex: "FTNO_TRANSAKSI",
            key: "DIAGNOSA_LENGKAP",
            width: 260,
            render: (text, record) => {
                const diagnosa = record?.DIAGNOSA_LENGKAP || [];
                const tindakan = record?.TINDAKAN_LENGKAP || [];

                if (diagnosa.length === 0 && tindakan.length === 0) {
                    return <span style={{ color: "gray" }}>-</span>;
                }

                return (
                    <div>
                        {diagnosa.length > 0 && (
                            <CodeList label="Dx" items={diagnosa} />
                        )}
                        {tindakan.length > 0 && (
                            <div style={{ marginTop: 4 }}>
                                <CodeList label="Px" items={tindakan} />
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            title: "Alert Kode Diagnosa & Prosedur",
            dataIndex: "ALERTS",
            key: "KODE_DIAGNOSA",
            width: 260,
            render: (alerts) => {
                if (!alerts || alerts.length === 0) {
                    return <span style={{ color: "gray" }}>-</span>;
                }

                // Kelompokkan deskripsi per kode ICD, lalu tulis langsung sebagai teks
                const grouped = {};
                alerts.forEach((a) => {
                    if (!grouped[a.icd_code]) grouped[a.icd_code] = [];
                    grouped[a.icd_code].push(stripHtml(a.description));
                });

                return (
                    <div style={{ fontSize: 12, lineHeight: "18px" }}>
                        {Object.entries(grouped).map(([code, descs]) => (
                            <div key={code} style={{ marginBottom: 4 }}>
                                <strong style={{ color: "#d46b08" }}>
                                    {code}
                                </strong>
                                {descs.map((d, i) => (
                                    <div key={i} style={{ paddingLeft: 8 }}>
                                        {d}
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                );
            },
        },
        {
            title: "Perkiraan Klaim (Rp)",
            dataIndex: "klaim",
            key: "klaim",
            align: "right",
            render: (text, record) => {
                let perkiraanKlaim = !naikKelasSanitize(record?.RAWAT_NAIK)
                    ? record?.FTTARIPINACBG
                    : naikKelasSanitize(record?.RAWAT_NAIK) == 1
                    ? record?.FTTARIPINACBG1
                    : naikKelasSanitize(record?.RAWAT_NAIK) == 2
                    ? record?.FTTARIPINACBG2
                    : naikKelasSanitize(record?.RAWAT_NAIK) == "vip"
                    ? record?.FTTARIPINACBG1
                    : null; // Jika tidak ada klaim, set null

                return (
                    <>
                        {perkiraanKlaim !== null
                            ? Math.abs(perkiraanKlaim).toLocaleString()
                            : "-"}
                    </>
                );
            },
        },
        {
            title: "Billing Sementara (Rp)",
            dataIndex: "TOTAL_BILL",
            key: "TOTAL_BILL",
            align: "right",
            render: (text, record) => {
                let totalBill = parseFloat(text) || 0;
                let perkiraanKlaim = !naikKelasSanitize(record?.RAWAT_NAIK)
                    ? record?.FTTARIPINACBG
                    : naikKelasSanitize(record?.RAWAT_NAIK) == 1
                    ? record?.FTTARIPINACBG1
                    : naikKelasSanitize(record?.RAWAT_NAIK) == 2
                    ? record?.FTTARIPINACBG2
                    : naikKelasSanitize(record?.RAWAT_NAIK) == "vip"
                    ? record?.FTTARIPINACBG1
                    : null; // Jika bukan BPJS, perkiraan klaim null

                // Jika perkiraan klaim null, tidak perlu hitung selisih
                if (perkiraanKlaim === null) {
                    return (
                        <Typography.Text>
                            <div
                                className="rm-html"
                                dangerouslySetInnerHTML={{
                                    __html: Math.abs(text).toLocaleString(),
                                }}
                            />
                        </Typography.Text>
                    );
                }

                let selisih = totalBill - perkiraanKlaim;
                let color = selisih > 0 ? "red" : "green"; // Rugi (merah) jika totalBill lebih besar

                return (
                    <div>
                        <Typography.Text style={{ color }}>
                            {Math.abs(text).toLocaleString()}
                        </Typography.Text>
                        <br />
                        <Typography.Text style={{ color }}>
                            {selisih >= 0
                                ? `-${selisih.toLocaleString()}`
                                : `+${Math.abs(selisih).toLocaleString()}`}
                        </Typography.Text>
                    </div>
                );
            },
        },
        {
            title: "Konfirmasi Koder",
            dataIndex: "KONFIRMASI_KODER",
            key: "KONFIRMASI_KODER",
            render: (text, record) => (
                <>
                    <div className="rm-html" dangerouslySetInnerHTML={{ __html: text }} />
                    {rolename == "koder" && (
                        <a
                            onClick={() => {
                                handleOpenModal({
                                    key: "KONFIRMASI_KODER",
                                    data_record: record,
                                    value: text,
                                });
                            }}
                        >
                            <EditOutlined />
                        </a>
                    )}
                </>
            ),
        },
        {
            title: "Rekomendasi Dokter Bangsal",
            dataIndex: "REKOMENDASI_DOKTER_BANGSAL",
            key: "REKOMENDASI_DOKTER_BANGSAL",
            render: (text, record) => (
                <>
                    <div className="rm-html" dangerouslySetInnerHTML={{ __html: text }} />
                    {rolename == "dokter" && (
                        <a
                            onClick={() => {
                                handleOpenModal({
                                    key: "REKOMENDASI_DOKTER_BANGSAL",
                                    data_record: record,
                                    value: text,
                                });
                            }}
                        >
                            <EditOutlined />
                        </a>
                    )}
                </>
            ),
        },
        {
            title: "Follow Up SPV Bangsal",
            dataIndex: "FOLLOW_UP_SPV_BANGSAL",
            key: "FOLLOW_UP_SPV_BANGSAL",
            render: (text, record) => (
                <>
                    <div className="rm-html" dangerouslySetInnerHTML={{ __html: text }} />
                    {rolename == "spv_bangsal" && (
                        <a
                            onClick={() => {
                                handleOpenModal({
                                    key: "FOLLOW_UP_SPV_BANGSAL",
                                    data_record: record,
                                    value: text,
                                });
                            }}
                        >
                            <EditOutlined />
                        </a>
                    )}
                </>
            ),
        },
        {
            title: "Follow Up MPP",
            dataIndex: "FOLLOW_UP_MPP",
            key: "FOLLOW_UP_MPP",
            render: (text, record) => (
                <>
                    <div className="rm-html" dangerouslySetInnerHTML={{ __html: text }} />
                    {rolename == "mpp" && (
                        <a
                            onClick={() => {
                                handleOpenModal({
                                    key: "FOLLOW_UP_MPP",
                                    data_record: record,
                                    value: text,
                                });
                            }}
                        >
                            <EditOutlined />
                        </a>
                    )}
                </>
            ),
        },
    ];

    const [scrollY, setScrollY] = useState(400);

    // Filter yang sedang ditampilkan (sumbernya URL query string)
    const [initialFilter] = useState(readFilterFromUrl);
    const [filter, setFilter] = useState(initialFilter);
    // Isian form filter (belum tentu sudah dicari)
    const [form, setForm] = useState(initialFilter);

    const [dataSource, setDataSource] = useState([]);
    const [totalData, setTotalData] = useState(0);
    const [loadingFetchData, setLoadingFetchData] = useState(false);
    const [openModalUpdate, setOpenModalUpdate] = useState(false);
    const [loadingSave, setLoadingSave] = useState(false);

    const [modalUpdateRecord, setModalUpdateRecord] = useState(null);
    const [modalUpdateKey, setModalUpdateKey] = useState(null);
    const [modalUpdateKodeReg, setModalUpdateKodeReg] = useState(null);
    const [modalUpdateValue, setModalUpdateValue] = useState(null);
    const [customerData, setCustomerData] = useState([]);

    // Nomor request terakhir, untuk membuang response request yang sudah usang
    const requestSeq = useRef(0);

    const handleOpenModal = (param) => {
        setModalUpdateRecord(param?.data_record);
        setModalUpdateKey(param?.key);
        setModalUpdateKodeReg(param?.data_record?.FTNO_TRANSAKSI);
        setModalUpdateValue(param?.value);
        setOpenModalUpdate(true);
    };

    const fetchCustomers = async () => {
        try {
            const response = await axios.get(route("rm.get_cusromers"));
            setCustomerData(response?.data || []);
        } catch (error) {
            console.error("Error fetching customers: ", error);
        }
    };

    const naikKelasSanitize = (naik_kelas) => {
        if (!naik_kelas) {
            return null;
        }
        if (naik_kelas === "-- Pilih --") {
            return null;
        }

        // Pola regex untuk menangkap angka di awal dan teks setelahnya
        const match = naik_kelas.match(/^(\d+)\.\s*(.+)$/);
        if (!match) {
            return null;
        }

        const [, angka] = match;
        const mapping = {
            1: "1",
            2: "vip",
            3: "1",
            4: "2",
        };

        return mapping[angka] || null;
    };

    const fetchData = useCallback(async (f) => {
        const seq = ++requestSeq.current;
        setLoadingFetchData(true);
        try {
            const { data } = await axios.get(
                route("casemix.ranap-monit.list_pasien_data"),
                {
                    params: {
                        ...toFilterParams(f),
                        page: f.page,
                        per_page: f.per_page,
                    },
                }
            );
            if (seq !== requestSeq.current) return; // ada request yang lebih baru
            setDataSource(data.pasiens);
            setTotalData(data.total);
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            if (seq === requestSeq.current) setLoadingFetchData(false);
        }
    }, []);

    // Terapkan filter: simpan ke URL lalu ambil data
    const applyFilter = (next) => {
        setFilter(next);
        writeFilterToUrl(next);
        fetchData(next);
    };

    const handleUpdate = () => {
        if (modalUpdateValue?.length > 1000) {
            return alert("Maksimal karakter 1000");
        }

        setLoadingSave(true);

        axios
            .post(
                route("casemix.ranap-monit.update_monit_row", {
                    kode_reg: modalUpdateKodeReg,
                }),
                {
                    key: modalUpdateKey,
                    data: modalUpdateValue,
                }
            )
            .then(() => {
                setLoadingSave(false);
                setOpenModalUpdate(false);
                fetchData(filter);
                return notification.success({
                    placement: "bottomRight",
                    message: "Sukses",
                    description: "Data berhasil disimpan",
                });
            })
            .catch((error) => {
                setLoadingSave(false);
                return notification.error({
                    placement: "bottomRight",
                    message: "Gagal Memperbarui Data",
                    description: error.response?.data?.message,
                });
            });
    };

    const hadleCetakKlaim = () => {
        if (!filter.bangsal) {
            return alert("Pilih bangsal terlebih dahulu");
        }
        const query = new URLSearchParams(
            withoutEmpty(toFilterParams(filter))
        ).toString();

        window.open(
            `${route("casemix.ranap-monit.download_pasien_data_xls").toString()}?${query}`,
            "_blank"
        );
    };

    const handleCari = () => {
        if (!form.bangsal) {
            return alert("Pilih bangsal terlebih dahulu");
        }
        if (form.bangsal == "all") {
            return alert("Pilih salah satu bangsal");
        }
        applyFilter({ ...form, page: 1 });
    };

    const handlePageChange = (page, perPage) => {
        applyFilter({ ...filter, page, per_page: perPage });
    };

    useEffect(() => {
        const screenWidth = window.innerWidth;
        setScrollY(screenWidth > 1280 ? 500 : 400);

        fetchCustomers();
        // Data baru diambil jika ada bangsal di URL (mis. halaman di-refresh setelah Cari)
        if (initialFilter.bangsal) {
            fetchData(initialFilter);
        }
    }, []);

    // Terapkan lebar kolom yang seragam
    const tableColumns = columns.map((col) => ({
        ...col,
        width: COLUMN_WIDTHS[col.key] ?? col.width,
    }));
    const tableScrollX = tableColumns.reduce(
        (sum, col) => sum + (col.width || 120),
        0
    );

    const optionsBangsal = [
        { value: "all", label: "Semua" }, // opsi default
        ...bangsal.map((item) => ({
            value: item.FMKAMAR_ID,
            label: item.FMKAMARN,
        })),
    ];

    if (!rolename) {
        return (
            <AuthenticatedLayout
                user={auth.user}
                header={
                    <p className="font-semibold text-lg text-gray-800 leading-tight">
                        Pasien Ranap
                    </p>
                }
            >
                Akses tidak dijikan
            </AuthenticatedLayout>
        );
    }

    return (
        <AuthenticatedLayout
            user={auth.user}
            header={
                <p className="font-semibold text-lg text-gray-800 leading-tight">
                    Pasien Ranap
                </p>
            }
        >
            <Head title="Pasien Ranap" />
            <Card title="Pasien Ranap">
                <Row gutter={16} style={{ marginBottom: 10 }}>
                    <Col span={3}>
                        <Typography.Text strong>Bulan Masuk</Typography.Text>
                        <DatePicker
                            style={{ width: "100%" }}
                            allowClear
                            value={
                                form.masuk ? dayjs(form.masuk, "YYYY-MM") : null
                            }
                            onChange={(date, dateString) =>
                                setForm((f) => ({
                                    ...f,
                                    masuk: dateString || null,
                                }))
                            }
                            picker="month"
                            placeholder="Pilih Bulan/Tahun"
                            disabledDate={(current) =>
                                current && current > moment().endOf("day")
                            }
                        />
                    </Col>
                    <Col span={3}>
                        <Typography.Text strong>Bulan Keluar</Typography.Text>
                        <DatePicker
                            style={{ width: "100%" }}
                            allowClear
                            value={
                                form.keluar
                                    ? dayjs(form.keluar, "YYYY-MM")
                                    : null
                            }
                            onChange={(date, dateString) =>
                                setForm((f) => ({
                                    ...f,
                                    keluar: dateString || null,
                                }))
                            }
                            picker="month"
                            placeholder="Pilih Bulan/Tahun"
                            disabledDate={(current) =>
                                current && current > moment().endOf("day")
                            }
                        />
                    </Col>
                    <Col span={3}>
                        <Typography.Text strong>Nomer RM</Typography.Text>
                        <Input
                            allowClear
                            placeholder="Nomor RM"
                            value={form.rm}
                            onChange={(e) =>
                                setForm((f) => ({ ...f, rm: e.target.value }))
                            }
                            onPressEnter={handleCari}
                        />
                    </Col>
                    <Col span={4}>
                        <Typography.Text strong>Status</Typography.Text>
                        <Select
                            value={form.status}
                            allowClear
                            placeholder="Pilih status"
                            style={{ width: "100%" }}
                            onChange={(value) =>
                                setForm((f) => ({ ...f, status: value }))
                            }
                            options={[
                                { value: "dirawat", label: "Dirawat" },
                                {
                                    value: "sudah_pulang",
                                    label: "Sudah Pulang",
                                },
                                { value: "semua", label: "Semua" },
                            ]}
                        />
                    </Col>
                    <Col span={4}>
                        <Typography.Text strong>Bangsal</Typography.Text>
                        <Select
                            value={form.bangsal}
                            placeholder="Pilih bangsal"
                            style={{ width: "100%" }}
                            options={optionsBangsal}
                            onChange={(value) =>
                                setForm((f) => ({ ...f, bangsal: value }))
                            }
                        />
                    </Col>
                    <Col span={2}>
                        <Typography.Text strong>&nbsp;</Typography.Text>
                        <Button block type="primary" onClick={handleCari}>
                            Cari
                        </Button>
                    </Col>
                    <Col span={2}>
                        <Typography.Text strong>&nbsp;</Typography.Text>
                        <Button block onClick={hadleCetakKlaim}>
                            Download XLS
                        </Button>
                    </Col>
                </Row>
                <small>
                    total data: {totalData}. Page: {filter.page}. Perpage:{" "}
                    {filter.per_page}
                </small>
                <style>{monitTableStyle}</style>
                <Table
                    bordered
                    className="rm-monit-table"
                    loading={loadingFetchData}
                    dataSource={dataSource}
                    columns={tableColumns}
                    size="small"
                    rowKey="FTNO_TRANSAKSI"
                    scroll={{
                        x: tableScrollX,
                        y: scrollY,
                    }}
                    pagination={{
                        simple: true,
                        current: filter.page,
                        total: totalData,
                        pageSize: filter.per_page,
                        onChange: handlePageChange,
                    }}
                />
            </Card>
            <Modal
                destroyOnClose
                title={modalUpdateKey
                    ?.replace(/_/g, " ")
                    .replace(/\b\w/g, (char) => char.toUpperCase())}
                open={openModalUpdate}
                closable={false}
                width={700}
                footer={[
                    <Button
                        key="back"
                        onClick={() => setOpenModalUpdate(false)}
                        loading={loadingSave}
                    >
                        Cancel
                    </Button>,
                    <Button
                        key="submit"
                        type="primary"
                        onClick={handleUpdate}
                        loading={loadingSave}
                    >
                        Simpan
                    </Button>,
                ]}
            >
                Detail Pasien:
                <p>
                    No RM: <strong>{modalUpdateRecord?.FTKD_PASIEN} </strong>{" "}
                    Nama Pasien:{" "}
                    <strong>{modalUpdateRecord?.NAMAPASIEN}</strong> No
                    Transakasi:{" "}
                    <strong>{modalUpdateRecord?.FTNO_TRANSAKSI} </strong>
                </p>
                {modalUpdateKey === "naik_kelas" ? (
                    <Input
                        value={modalUpdateValue}
                        onChange={(e) => setModalUpdateValue(e.target.value)}
                    />
                ) : (
                    <ReactQuill
                        theme="snow"
                        value={modalUpdateValue}
                        onChange={setModalUpdateValue}
                    />
                )}
            </Modal>
        </AuthenticatedLayout>
    );
}
