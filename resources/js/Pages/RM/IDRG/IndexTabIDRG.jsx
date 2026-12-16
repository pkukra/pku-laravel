import React, { useState, useEffect } from "react";
import { Row, Col, Button, Modal, notification, Divider, Tag } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import axios from "axios";

import DiagnosaListIDRG from "./DiagnosaListIDRG";
import ProcedureListIDRG from "./ProcedureListIDRG";
import { useCanProsesKlaim } from "@/utils/role";

function Index({
    pasien,
    setDisableINACBG,
    fetchIDRGData,
    fetchINACBGData,
    idrgGroupData,
    loadingFetchIdrgData,
    isKlaimFinal,
    reFetchPasien,
}) {
    const canProsesKlaim = useCanProsesKlaim();
    const [modalBridgeOpen, setModalBridgeOpen] = useState(false);
    const [grupingLoading, setGrupingLoading] = useState(false);
    const [diagnosaTab, setDiagnosaTab] = useState([]);

    const [modalFinalOpen, setModalFinalOpen] = useState(false);
    const [finalLoading, setFinalLoading] = useState(false);

    const [finalUmumLoading, setFinalUmumLoading] = useState(false);

    const [modalReEditIDRGOpen, setModalReEditIDRGOpen] = useState(false);
    const [reeditLoading, setReeditLoading] = useState(false);

    const [selectedTopupOption, setSelectedTopupOption] = useState([]);
    const [modalGroupingDuaOpen, setModalGroupingDuaOpen] = useState(false);

    const no_sep = pasien?.FMNOSEP || null;
    let customer_id = pasien?.FRPCUSTOMER_ID;
    if (pasien?.JENIS_RAWAT == "ranap") {
        customer_id = pasien?.PRWIKD_CUSTOMER;
    }

    const RupiahFormat = (x) => {
        const number = Number(x);
        const formatted = new Intl.NumberFormat("id-ID").format(number);
        return formatted;
    };

    const handleBridgingData = async () => {
        setGrupingLoading(true);
        let routeName = "rm.pasien-rujukan.bridging_data_idrg";
        if (pasien?.JENIS_RAWAT == "ranap") {
            routeName = "rm.pasien-inap.bridging_data_idrg";
        }
        try {
            const response = await axios.post(
                route(routeName, {
                    no_sep: no_sep,
                }),
            );

            if (response?.data?.status === "nok") {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.error,
                });
            }

            if (response?.data?.response?.metadata?.code === 400) {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.response?.metadata?.message,
                });
            }

            return notification.success({
                placement: "topRight",
                message: "Sukses!",
                description: "Sukses bridging and grouping IDRG",
            });
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setGrupingLoading(false);
            setModalBridgeOpen(false);
            fetchIDRGData();
        }
    };

    const handleFinalData = async () => {
        setFinalLoading(true);

        let routeName = "rm.pasien-rujukan.bridging_final_idrg";
        if (pasien?.JENIS_RAWAT == "ranap") {
            routeName = "rm.pasien-inap.bridging_final_idrg";
        }
        try {
            const response = await axios.post(
                route(routeName, {
                    no_sep: no_sep,
                }),
            );

            if (response?.data?.status === "nok") {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.error,
                });
            }

            if (response?.data?.response?.metadata?.code === 400) {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.response?.metadata?.message,
                });
            }

            return notification.success({
                placement: "topRight",
                message: "Sukses!",
                description: "Sukses final IDRG",
            });
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setFinalLoading(false);
            setModalFinalOpen(false);
            fetchIDRGData();
        }
    };

    const handleFinalPasienUmum = async () => {
        if (diagnosaTab.length < 1) {
            return notification.warning({
                placement: "topRight",
                description: "Belum ada diagnosa.",
            });
        }
        setFinalUmumLoading(true);

        let routeName = "rm.pasien-rujukan.final_pasien_umum";
        let kode_reg = pasien?.FRPNOTRANSAKSI;
        let kode_reg_kj = pasien?.FRPNOTRANSAKSIKJ;

        if (pasien?.JENIS_RAWAT == "ranap") {
            routeName = "rm.pasien-inap.final_pasien_umum";
            kode_reg = pasien?.FTNO_TRANSAKSI;
            kode_reg_kj = pasien?.FTNO_TRANSAKSI;
        }
        try {
            const response = await axios.post(route(routeName), {
                kode_reg,
                kode_reg_kj,
            });
            if (response?.data?.status == "nok") {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.message,
                });
            }

            return notification.success({
                placement: "topRight",
                message: "Sukses!",
                description: "Final data Berhasil",
            });
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            reFetchPasien();
            setFinalUmumLoading(false);
        }
    };

    const handleEditUlangData = async () => {
        setReeditLoading(true);
        let routeName = "rm.pasien-rujukan.edit_ulang_idrg";
        if (pasien?.JENIS_RAWAT == "ranap") {
            routeName = "rm.pasien-inap.edit_ulang_idrg";
        }
        try {
            const response = await axios.post(
                route(routeName, {
                    no_sep: no_sep,
                }),
            );

            if (response?.data?.status == "nok") {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.error,
                });
            }

            if (response?.data?.response?.metadata?.code == 400) {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.response?.metadata?.message,
                });
            }

            return notification.success({
                placement: "topRight",
                message: "Sukses!",
                description: "Sukses Edit Ulang IDRG",
            });
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            setReeditLoading(false);
            setModalReEditIDRGOpen(false);
            fetchIDRGData();
            fetchINACBGData();
        }
    };

    const isFinalIDRG = idrgGroupData?.is_final == 1;

    const disableBridgeButton = () => {
        if (eklaim_group_data?.hasOwnProperty("mdc_number")) {
            return true; // Disable if already grouped
        }
        if (isFinalIDRG) {
            return true; // Disable if already finalized
        }
        if (diagnosaTab.length == 0) {
            return true; // Disable if no diagnoses
        }
        if (!["X002", "X003"].includes(customer_id)) {
            return true; // Disable jika bukan X002 atau X003
        }
        if (pasien?.JENIS_RAWAT == "rajal") {
            if (!pasien?.SUDAH_DIKREDIT) {
                return true; // Disable jika belum dikredit, khusus untuk pasien rawat jalan
            }
        }
        return false; // Enable otherwise
    };

    const disableFinalButton = () => {
        if (isFinalIDRG) {
            return true; // Disable if already finalized
        }
        if (eklaim_group_data?.mdc_number === "36") {
            return true;
        }
        if (idrgGroupData === null) {
            return true;
        }
        return false; // Enable otherwise
    };

    const handleGroupingStageDua = async () => {
        setGrupingLoading(true);
        let routeName = "rm.pasien-rujukan.grouping_idrg_stage_dua";
        if (pasien?.JENIS_RAWAT == "ranap") {
            routeName = "rm.pasien-inap.grouping_idrg_stage_dua";
        }

        try {
            const selectedTopupOptionFormatted = selectedTopupOption
                .map((item) => item.code)
                .join("#");

            const response = await axios.post(
                route(routeName, {
                    no_sep: no_sep,
                }),
                {
                    topup_options: selectedTopupOptionFormatted,
                },
            );

            if (response?.data?.status === "nok") {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.error,
                });
            }

            if (response?.data?.response?.metadata?.code != 200) {
                return notification.warning({
                    placement: "topRight",
                    description: response?.data?.response?.metadata?.message,
                });
            }

            return notification.success({
                placement: "topRight",
                message: "Sukses!",
                description: "Sukses grouping stage dua IDRG",
            });
        } catch (error) {
            console.error("Error fetching data:", error);
        } finally {
            fetchIDRGData();
            setModalGroupingDuaOpen(false);
            setGrupingLoading(false);
        }
    };

    useEffect(() => {
        if (no_sep) {
            fetchIDRGData();
        }
    }, [no_sep]);

    useEffect(() => {
        const isFinal = idrgGroupData?.is_final == "1";
        setDisableINACBG(!isFinal); // kebalikan: jika final, maka disable = false
    }, [idrgGroupData]);

    const eklaim_group_data = JSON.parse(
        idrgGroupData?.response_eklaim || "{}",
    );

    return (
        <>
            <h3>iDRG</h3>
            <Row gutter={12}>
                <Col span={12}>
                    <DiagnosaListIDRG
                        isFinalIDRG={isFinalIDRG}
                        pasien={pasien}
                        setDiagnosaTab={setDiagnosaTab}
                        fetchIDRGData={fetchIDRGData}
                    />
                </Col>
                <Col span={12}>
                    <ProcedureListIDRG
                        pasien={pasien}
                        isFinalIDRG={isFinalIDRG}
                        fetchIDRGData={fetchIDRGData}
                    />
                </Col>
            </Row>
            <Row gutter={12} style={{ marginTop: 16 }}>
                <Col span={12} />
                <Col span={12}>
                    {pasien?.LANJUT_RANAP == true ||
                    (customer_id != "X002" && customer_id != "X003") ? (
                        <div style={{ marginBottom: 8 }}>
                            <p>
                                {pasien?.LANJUT_RANAP == true ? (
                                    <strong>Pasien Lanjut Ranap</strong>
                                ) : (
                                    <strong>Pasien Non BPJS</strong>
                                )}
                            </p>
                            <p>
                                <strong>Status :</strong>{" "}
                                {pasien?.FKUNCI_VALIDASI == "1"
                                    ? "Final"
                                    : "Belum Final"}
                            </p>

                            {canProsesKlaim && (
                                <Button
                                        loading={finalUmumLoading}
                                        disabled={finalUmumLoading}
                                        key="submit"
                                        type="primary"
                                        onClick={handleFinalPasienUmum}
                                        style={{ background: "#33cc33" }}
                                    >
                                        Final Pasien
                                </Button>
                            )}
                        </div>
                    ) : (
                        <>
                            <Divider> Hasil Grouping iDRG </Divider>
                            {loadingFetchIdrgData ? (
                                <p>Loading...</p>
                            ) : (
                                <table
                                    style={{
                                        borderCollapse: "collapse",
                                        width: "100%",
                                        margin: 10,
                                    }}
                                >
                                    <tbody>
                                        <tr>
                                            <td style={{ width: "20%" }}>
                                                Status Grouping
                                            </td>
                                            <td>
                                                {idrgGroupData ? (
                                                    <strong>
                                                        Sudah Grouping
                                                    </strong>
                                                ) : (
                                                    <strong>
                                                        Belum Grouping
                                                    </strong>
                                                )}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>Status Final IDRG</td>
                                            <td>
                                                {isFinalIDRG ? (
                                                    <strong>Sudah Final</strong>
                                                ) : (
                                                    <strong>Belum Final</strong>
                                                )}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>MDC Number</td>
                                            <td>
                                                {eklaim_group_data?.mdc_number}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td
                                                style={{
                                                    verticalAlign: "top",
                                                }}
                                            >
                                                MDC Description
                                            </td>
                                            <td
                                                style={{
                                                    verticalAlign: "top",
                                                }}
                                            >
                                                {
                                                    eklaim_group_data?.mdc_description
                                                }
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>DRG Code</td>
                                            <td>
                                                {eklaim_group_data?.drg_code}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>DRG Description</td>
                                            <td>
                                                {
                                                    eklaim_group_data?.drg_description
                                                }
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>DRG Cost Weight</td>
                                            <td>
                                                {eklaim_group_data?.cost_weight}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>NBR</td>
                                            <td>
                                                Rp{" "}
                                                {RupiahFormat(
                                                    eklaim_group_data?.nbr,
                                                )}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>Total Klaim</td>
                                            <td>
                                                Rp{" "}
                                                {RupiahFormat(
                                                    eklaim_group_data?.total_tarif,
                                                )}{" "}
                                                - Total Cost Weight:{" "}
                                                {
                                                    eklaim_group_data?.total_cost_weight
                                                }
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>Topup</td>
                                            <td>
                                                {eklaim_group_data?.topup
                                                    ?.length ? (
                                                    <table
                                                        style={{
                                                            width: "100%",
                                                            borderCollapse:
                                                                "collapse",
                                                            border: "1px solid #000",
                                                        }}
                                                    >
                                                        <thead>
                                                            <tr>
                                                                <th
                                                                    style={{
                                                                        border: "1px solid #000",
                                                                        padding:
                                                                            "4px",
                                                                    }}
                                                                >
                                                                    Kode
                                                                </th>
                                                                <th
                                                                    style={{
                                                                        border: "1px solid #000",
                                                                        padding:
                                                                            "4px",
                                                                    }}
                                                                >
                                                                    Deskripsi
                                                                </th>
                                                                <th
                                                                    style={{
                                                                        border: "1px solid #000",
                                                                        padding:
                                                                            "4px",
                                                                    }}
                                                                >
                                                                    Qty
                                                                </th>
                                                                <th
                                                                    style={{
                                                                        border: "1px solid #000",
                                                                        padding:
                                                                            "4px",
                                                                    }}
                                                                >
                                                                    Tarif
                                                                </th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {eklaim_group_data.topup.map(
                                                                (
                                                                    item,
                                                                    index,
                                                                ) => (
                                                                    <tr
                                                                        key={
                                                                            index
                                                                        }
                                                                    >
                                                                        <td
                                                                            style={{
                                                                                border: "1px solid #000",
                                                                                padding:
                                                                                    "4px",
                                                                            }}
                                                                        >
                                                                            {
                                                                                item.code
                                                                            }
                                                                        </td>
                                                                        <td
                                                                            style={{
                                                                                border: "1px solid #000",
                                                                                padding:
                                                                                    "4px",
                                                                            }}
                                                                        >
                                                                            {
                                                                                item.description
                                                                            }
                                                                        </td>
                                                                        <td
                                                                            style={{
                                                                                border: "1px solid #000",
                                                                                padding:
                                                                                    "4px",
                                                                                textAlign:
                                                                                    "center",
                                                                            }}
                                                                        >
                                                                            {
                                                                                item.qty
                                                                            }
                                                                        </td>
                                                                        <td
                                                                            style={{
                                                                                border: "1px solid #000",
                                                                                padding:
                                                                                    "4px",
                                                                                textAlign:
                                                                                    "right",
                                                                            }}
                                                                        >
                                                                            Rp{" "}
                                                                            {RupiahFormat(
                                                                                item.tariff,
                                                                            )}
                                                                        </td>
                                                                    </tr>
                                                                ),
                                                            )}
                                                        </tbody>
                                                    </table>
                                                ) : (
                                                    "-"
                                                )}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>KRIS Cost Weight</td>
                                            <td>
                                                {
                                                    eklaim_group_data?.kris_cost_weight
                                                }
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>Sub-Acute Weight</td>
                                            <td>
                                                {
                                                    eklaim_group_data?.sub_acute_weight
                                                }
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>Chronic Weight</td>
                                            <td>
                                                {
                                                    eklaim_group_data?.chronic_weight
                                                }
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            )}

                            {!canProsesKlaim ||
                            eklaim_group_data?.topup_options?.length == 0 ||
                            isFinalIDRG ? (
                                <></>
                            ) : (
                                <>
                                    <Divider> Pilihan Topup </Divider>
                                    <table
                                        style={{
                                            borderCollapse: "collapse",
                                            width: "100%",
                                            marginBottom: "10px",
                                        }}
                                    >
                                        <tbody>
                                            <tr style={{ marginBottom: 10 }}>
                                                <th
                                                    style={{
                                                        textAlign: "left",
                                                        border: "1px solid #ccc",
                                                        padding: 8,
                                                    }}
                                                >
                                                    Selected Topup
                                                </th>
                                                <th
                                                    style={{
                                                        textAlign: "left",
                                                        border: "1px solid #ccc",
                                                        padding: 8,
                                                        height: 30,
                                                    }}
                                                >
                                                    {selectedTopupOption.length ===
                                                    0 ? (
                                                        <span>
                                                            Tidak ada CMG
                                                            dipilih
                                                        </span>
                                                    ) : (
                                                        selectedTopupOption.map(
                                                            (cmg) => (
                                                                <Tag
                                                                    key={
                                                                        cmg.code
                                                                    }
                                                                    closable
                                                                    onClose={() =>
                                                                        setSelectedTopupOption(
                                                                            (
                                                                                prev,
                                                                            ) =>
                                                                                prev.filter(
                                                                                    (
                                                                                        item,
                                                                                    ) =>
                                                                                        item.code !==
                                                                                        cmg.code,
                                                                                ),
                                                                        )
                                                                    }
                                                                    style={{
                                                                        marginBottom: 5,
                                                                    }}
                                                                >
                                                                    {cmg.code} -{" "}
                                                                    {
                                                                        cmg.description
                                                                    }{" "}
                                                                    <br />
                                                                    {
                                                                        cmg.description
                                                                    }
                                                                </Tag>
                                                            ),
                                                        )
                                                    )}
                                                </th>
                                                <th
                                                    style={{
                                                        border: "1px solid #ccc",
                                                    }}
                                                ></th>
                                            </tr>
                                            <tr>
                                                <th
                                                    width={"15%"}
                                                    style={{
                                                        textAlign: "left",
                                                        border: "1px solid #ccc",
                                                        padding: 8,
                                                    }}
                                                >
                                                    Code
                                                </th>
                                                <th
                                                    width={"40%"}
                                                    style={{
                                                        textAlign: "left",
                                                        border: "1px solid #ccc",
                                                        padding: 8,
                                                    }}
                                                >
                                                    Description / Type
                                                </th>
                                                <th
                                                    width={"10%"}
                                                    style={{
                                                        textAlign: "center",
                                                        border: "1px solid #ccc",
                                                        padding: 8,
                                                    }}
                                                >
                                                    Action
                                                </th>
                                            </tr>
                                            {eklaim_group_data?.topup_options?.map(
                                                (item) => (
                                                    <tr key={item?.code}>
                                                        <td
                                                            style={{
                                                                verticalAlign:
                                                                    "top",
                                                                border: "1px solid #ccc",
                                                                padding: 8,
                                                            }}
                                                        >
                                                            {item?.code}
                                                        </td>
                                                        <td
                                                            style={{
                                                                verticalAlign:
                                                                    "top",
                                                                border: "1px solid #ccc",
                                                                padding: 8,
                                                            }}
                                                        >
                                                            {item?.description}{" "}
                                                            <br />
                                                            <small>
                                                                {item?.type}
                                                            </small>
                                                        </td>
                                                        <td
                                                            style={{
                                                                verticalAlign:
                                                                    "top",
                                                                textAlign:
                                                                    "center",
                                                                border: "1px solid #ccc",
                                                                padding: 8,
                                                            }}
                                                        >
                                                            <a
                                                                onClick={() => {
                                                                    const exists =
                                                                        selectedTopupOption.find(
                                                                            (
                                                                                selected,
                                                                            ) =>
                                                                                selected.code ===
                                                                                item.code,
                                                                        );
                                                                    const sameType =
                                                                        selectedTopupOption.find(
                                                                            (
                                                                                selected,
                                                                            ) =>
                                                                                selected.type ===
                                                                                item.type,
                                                                        );

                                                                    if (
                                                                        !exists &&
                                                                        !sameType
                                                                    ) {
                                                                        setSelectedTopupOption(
                                                                            (
                                                                                prev,
                                                                            ) => [
                                                                                ...prev,
                                                                                item,
                                                                            ],
                                                                        );
                                                                    } else if (
                                                                        sameType
                                                                    ) {
                                                                        return notification.warning(
                                                                            {
                                                                                placement:
                                                                                    "top",
                                                                                description: `CMG dengan tipe "${item.type}" sudah dipilih`,
                                                                            },
                                                                        );
                                                                    }
                                                                }}
                                                            >
                                                                <PlusOutlined />
                                                            </a>
                                                        </td>
                                                    </tr>
                                                ),
                                            )}
                                        </tbody>
                                    </table>
                                </>
                            )}

                            {canProsesKlaim && (
                                <>
                                    <Button
                                        disabled={disableBridgeButton()}
                                        type="primary"
                                        onClick={() => {
                                            setModalBridgeOpen(true);
                                            return;
                                        }}
                                        style={{
                                            marginRight: 5,
                                            backgroundColor: " #33cc33",
                                        }}
                                    >
                                        Bridge & Grouping Stage-1
                                        {pasien?.JENIS_RAWAT == "rajal" &&
                                            !pasien?.SUDAH_DIKREDIT && (
                                                <small>(Belum Dikredit)</small>
                                            )}
                                    </Button>

                                    <Button
                                        disabled={
                                            // tambhan karena stage 2 untuk top up, tentunya jika topup kosong maka disable
                                            eklaim_group_data?.topup_options?.length ==
                                                0 ||
                                            selectedTopupOption.length == 0 ||
                                            isFinalIDRG
                                        }
                                        type="primary"
                                        onClick={() => {
                                            setModalGroupingDuaOpen(true);
                                            return;
                                        }}
                                        style={{
                                            marginRight: 5,
                                        }}
                                    >
                                        Grouping Stage-2
                                    </Button>

                                    {!isFinalIDRG ? (
                                        <Button
                                            type="primary"
                                            onClick={() => {
                                                setModalFinalOpen(true);
                                                return;
                                            }}
                                            disabled={disableFinalButton()}
                                            style={{ backgroundColor: " #cc66ff" }}
                                        >
                                            Final Data
                                        </Button>
                                    ) : (
                                        <Button
                                            disabled={isKlaimFinal}
                                            type="primary"
                                            style={{ backgroundColor: " #F3732F" }}
                                            variant="solid"
                                            onClick={() => {
                                                setModalReEditIDRGOpen(true);
                                                return;
                                            }}
                                        >
                                            Edit Ulang iDRG
                                        </Button>
                                    )}
                                </>
                            )}
                        </>
                    )}
                </Col>
            </Row>
            <Modal
                open={modalBridgeOpen}
                title="Bridging Data IDRG"
                onCancel={() => setModalBridgeOpen(false)}
                footer={[
                    <Button
                        key="back"
                        onClick={() => setModalBridgeOpen(false)}
                        loading={grupingLoading}
                    >
                        Cancel
                    </Button>,
                    <Button
                        key="submit"
                        type="primary"
                        loading={grupingLoading}
                        disabled={!no_sep}
                        onClick={handleBridgingData}
                        style={{ background: "#33cc33" }}
                    >
                        Ok, Bridge & Grouping Data
                    </Button>,
                ]}
            >
                <p>
                    <strong>Nomor SEP:</strong>{" "}
                    {no_sep || <span>Belum ada data SEP</span>}
                </p>
            </Modal>
            <Modal
                open={modalFinalOpen}
                title="Final Data IDRG"
                onCancel={() => setModalFinalOpen(false)}
                footer={[
                    <Button
                        key="back"
                        onClick={() => setModalFinalOpen(false)}
                        loading={finalLoading}
                    >
                        Cancel
                    </Button>,
                    <Button
                        key="submit"
                        type="primary"
                        loading={finalLoading}
                        disabled={!no_sep}
                        onClick={handleFinalData}
                        style={{ background: "#cc66ff" }}
                    >
                        Ok, Final Data
                    </Button>,
                ]}
            >
                <p>
                    <strong>Nomor SEP:</strong>{" "}
                    {no_sep || <span>Belum ada data SEP</span>}
                </p>
            </Modal>
            <Modal
                open={modalReEditIDRGOpen}
                title="Edit Ulang iDRG"
                onCancel={() => setModalReEditIDRGOpen(false)}
                footer={[
                    <Button
                        key="back"
                        onClick={() => setModalReEditIDRGOpen(false)}
                        loading={reeditLoading}
                    >
                        Cancel
                    </Button>,
                    <Button
                        type="primary"
                        loading={reeditLoading}
                        style={{ background: "#F3732F" }}
                        onClick={handleEditUlangData}
                    >
                        Ok, Edit Ulang iDRG
                    </Button>,
                ]}
            >
                <p>
                    <strong>Nomor SEP:</strong>{" "}
                    {no_sep || <span>Belum ada data SEP</span>}
                </p>
            </Modal>

            <Modal
                closable={false}
                open={modalGroupingDuaOpen}
                title="Grouping IDRG Stage Dua"
                onCancel={() => setModalGroupingDuaOpen(false)}
                footer={[
                    <Button
                        disabled={grupingLoading}
                        loading={grupingLoading}
                        key="back"
                        onClick={() => setModalGroupingDuaOpen(false)}
                    >
                        Cancel
                    </Button>,
                    <Button
                        loading={grupingLoading}
                        disabled={
                            grupingLoading || selectedTopupOption.length === 0
                        }
                        key="submit"
                        type="primary"
                        onClick={() => {
                            handleGroupingStageDua();
                            return;
                        }}
                        style={{ backgroundColor: " #33cc33" }}
                    >
                        Ok, Grouping IDRG Stage Dua
                    </Button>,
                ]}
            >
                <br />
                {no_sep ? (
                    <div>
                        <strong>Nomor SEP:</strong> {no_sep}
                    </div>
                ) : (
                    <strong>Belum ada data SEP</strong>
                )}
                <br />
                Selected Special CMG
                <br />
                {selectedTopupOption.length === 0 ? (
                    <span>Tidak ada CMG dipilih</span>
                ) : (
                    selectedTopupOption.map((cmg) => (
                        <Tag
                            key={cmg.code}
                            closable
                            onClose={() =>
                                setSelectedTopupOption((prev) =>
                                    prev.filter(
                                        (item) => item.code !== cmg.code,
                                    ),
                                )
                            }
                            style={{ marginBottom: 5 }}
                        >
                            {cmg.code} <br />
                            {cmg.description}
                        </Tag>
                    ))
                )}
            </Modal>
        </>
    );
}

export default Index;
