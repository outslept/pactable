"use client"

import { memo } from "react"

import { useTable } from "@tanstack/react-table"
import type { ColumnDef } from "@tanstack/react-table"

import { features } from "@/lib/data-table-features"
import type { PacmanTableFeatures } from "@/lib/data-table-features"
import type { MazeRow } from "@/lib/types"

interface PacmanDataTableProps {
  readonly columns: Array<ColumnDef<PacmanTableFeatures, MazeRow>>
  readonly data: Array<MazeRow>
}

export const PacmanDataTable = memo(function PacmanDataTable({
  columns,
  data,
}: PacmanDataTableProps) {
  const table = useTable({ features, data, columns })

  return (
    <table className="border-collapse bg-black">
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr key={row.id}>
            {row.getAllCells().map((cell) => (
              // One maze cell is 1em; `.maze` sets the font size.
              <td key={cell.id} className="size-[1em] p-0 align-middle">
                <table.FlexRender cell={cell} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
})
