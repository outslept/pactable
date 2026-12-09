"use client"

import * as React from "react"
import { useTable, type ColumnDef } from "@tanstack/react-table"

import { features, type PacmanTableFeatures } from "@/lib/data-table-features"
import type { MazeRow } from "@/lib/types"

interface PacmanDataTableProps {
  readonly columns: ColumnDef<PacmanTableFeatures, MazeRow>[]
  readonly data: MazeRow[]
}

export const PacmanDataTable = React.memo(function PacmanDataTable({
  columns,
  data,
}: PacmanDataTableProps) {
  const table = useTable({ features, data, columns })

  return (
    <table className="border-collapse bg-black">
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr key={row.id}>
            {row.getVisibleCells().map((cell) => (
              <td key={cell.id} className="h-5 w-5 p-0 align-middle">
                <table.FlexRender cell={cell} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
})
