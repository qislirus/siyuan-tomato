import {
  getBlockByID,
  setBlockAttrs,
} from '@/api'

/** 记录提示块的块属性标记：插件的记录样式（边框 / 配色）只作用于带此标记的提示块 */
export const RECORD_BLOCK_ATTR = 'custom-tomato-record'

/**
 * 给记录提示块打上样式标记（失败不影响写入流程）。
 * 直接 setBlockAttrs，不用 SQL 预检：块刚创建时 SQL 索引可能还没收录，
 * 预检会把新块误判成「已删除」而漏掉标记；块确实不存在时内核返回错误，
 * api.ts 的 request() 已关闭原生错误弹条，这里静默忽略即可。
 */
export async function tagRecordBlock(blockId: string): Promise<void> {
  if (!blockId) return
  try {
    await setBlockAttrs(blockId, { [RECORD_BLOCK_ATTR]: '1' })
  } catch (err) {
    console.warn('[siyuan-tomato] 标记记录块失败', err)
  }
}

/**
 * 查询记录块是否还存在（用户点击时用，基于 SQL 索引）：
 * true 存在；false 已被删除（或找不到）；null 查询失败、无法判断（调用方按存在处理）。
 * 不要在刚创建块后立刻调用——SQL 索引可能有短暂延迟。
 */
export async function recordBlockExists(blockId: string): Promise<boolean | null> {
  if (!blockId) return false
  try {
    const block = await getBlockByID(blockId)
    return !!block && !!block.id
  } catch (err) {
    console.warn('[siyuan-tomato] 查询记录块失败', err)
    return null
  }
}
