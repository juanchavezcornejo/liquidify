"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Button } from "../components/button/button"
import { CodeBlock } from "../components/code-block/code-block"
import { DatePicker } from "../components/date-picker/date-picker"
import { Gauge } from "../components/gauge/gauge"
import { PageControl } from "../components/page-control/page-control"
import { Sheet } from "../components/sheet/sheet"
import { Stepper } from "../components/stepper/stepper"
import { Table, type TableLabels } from "../components/table/table"

function ConsumerTextFixture() {
  const [changed, setChanged] = useState(false)
  const prefix = changed ? "ب" : "字"
  const name = (slot: string) => `${prefix} ${slot}`
  const tableText: TableLabels = {
    selection: name("選択"),
    selectAll: name("全行"),
    columns: name("列"),
    actions: name("操作"),
    showColumn: (label) => name(`表示 ${label}`),
    moveColumn: (label, direction) => name(`移動 ${label} ${direction}`),
    resizeColumn: (label) => name(`幅 ${label}`),
    columnWidthValueText: (width) => name(`幅値 ${width}`),
    selectRow: (label) => name(`行 ${label}`),
    expandRow: (label) => name(`展開 ${label}`),
    collapseRow: (label) => name(`閉鎖 ${label}`),
    moveRow: (label) => name(`移動行 ${label}`),
    dropRow: (label, position) => name(`配置 ${label} ${position}`),
    cancelMove: name("中止"),
    moving: name("移動中"),
    dropSucceeded: name("成功"),
    dropRejected: name("拒否"),
  }
  return (
    <div dir={changed ? "rtl" : "ltr"}>
      <Button aria-label="Cambiar texto" onClick={() => setChanged((value) => !value)}>
        Cambiar texto
      </Button>
      <Button aria-label={name("保存")} loading loadingLabel={name("処理中")}>
        {name("保存")}
      </Button>
      <span id="consumer-stepper-name">{name("人数")}</span>
      <Stepper
        aria-labelledby="consumer-stepper-name"
        incrementLabel={name("追加")}
        decrementLabel={name("削減")}
        defaultValue={2}
      />
      <PageControl
        aria-label={name("頁")}
        count={3}
        getPageLabel={(index, count) => name(`頁 ${index + 1}/${count}`)}
      />
      <Gauge label={name("温度")} value={0.5} aria-valuetext={name("半分")} />
      <CodeBlock
        source="const n = 1"
        labels={{ code: name("コード"), copy: name("複写"), copied: name("複写済"), copyFailed: name("複写失敗") }}
      />
      <DatePicker
        aria-label={name("日付")}
        defaultValue={new Date(2021, 8, 23)}
        firstDayOfWeek={1}
        labels={{
          previousMonth: name("前月"),
          nextMonth: name("翌月"),
          monthAndYear: name("年月"),
          month: name("月"),
          year: name("年"),
        }}
        formatters={{
          monthYearLabel: (year, month) => name(`年月 ${year}/${month + 1}`),
          monthName: (month) => name(`月 ${month + 1}`),
          weekdayAbbr: (day) => name(`曜 ${day}`),
          weekdayLong: (day) => name(`曜日 ${day}`),
          dayLabel: (date) => name(`日 ${date.getDate()}`),
          yearLabel: (year) => name(`年 ${year}`),
          fullDateLabel: (date) => name(`日付 ${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`),
        }}
      />
      <Table
        items={[{ id: "a" }, { id: "b" }]}
        columns={[
          {
            id: "name",
            header: name("列名"),
            label: name("列名"),
            renderCell: (row) => name(`項目 ${row.id}`),
            width: { ideal: "regular" },
            sortable: true,
          },
        ]}
        getRowId={(row) => row.id}
        getRowLabel={(row) => name(`項目 ${row.id}`)}
        selectionMode="multiple"
        customizable
        labels={tableText}
        dragDrop={{
          getDragItems: (rows) => rows.map((row) => ({ type: "text/plain", data: row.id })),
          onDrop: () => true,
        }}
      />
    </div>
  )
}
function ConsumerSheetFixture() {
  return (
    <Sheet
      defaultOpen
      aria-label="字 詳細"
      resizeLabel="字 高さ"
      getResizeValueText={(height) => `字 高さ値 ${height}`}
      detents={["medium", "large"]}
    >
      <p>字 内容</p>
    </Sheet>
  )
}
const meta = { title: "Regression/Consumer text", component: ConsumerTextFixture } satisfies Meta<
  typeof ConsumerTextFixture
>
export default meta
export const AllText: StoryObj<typeof meta> = {}
export const Resizing: StoryObj<typeof meta> = { render: () => <ConsumerSheetFixture /> }
