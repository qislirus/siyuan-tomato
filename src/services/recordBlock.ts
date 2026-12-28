import {
  getBlockAttrs,
  getBlockByID,
  setBlockAttrs,
} from '@/api'

/** 记录提示块的块属性标记：插件的记录样式（边框 / 配色）只作用于带此标记的提示块 */
export const RECORD_BLOCK_ATTR = 'custom-tomato-record'

/**
 * 在当前界面的 DOM 上给该块补上样式标记，样式立即生效。
 * 前端收到 setAttrs 事务时只把属性白名单回写到 DOM（不含自定义属性），
 * 所以块属性落库后还要手动补一次 DOM 属性。
 */
export function markRecordBlockInDom(blockId: string): void {
  if (!blockId) return
  try {
    document.querySelectorAll(`.protyle-wysiwyg [data-node-id="${blockId}"]`).forEach((el) => {
      el.setAttribute(RECORD_BLOCK_ATTR, '1')
    })
  } catch (err) {
    console.warn('[siyuan-tomato] 标记记录块 DOM 失败', err)
  }
}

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
    markRecordBlockInDom(blockId)
  } catch (err) {
    console.warn('[siyuan-tomato] 标记记录块失败', err)
  }
}

/**
 * 刚由编辑器插入的块专用：重复 setBlockAttrs 并用 getBlockAttrs 确认，直到内核持久化成功。
 * 编辑器插入的事务走异步队列发给内核，块属性请求可能抢先到达而找不到块，
 * 所以这里带重试；同时补 DOM 属性。成功返回 true，超时返回 false。
 */
export async function tagRecordBlockWhenReady(blockId: string, attempts = 10, delayMs = 120): Promise<boolean> {
  if (!blockId) return false
  for (let i = 0; i < attempts; i++) {
    try {
      await setBlockAttrs(blockId, { [RECORD_BLOCK_ATTR]: '1' })
      const attrs = await getBlockAttrs(blockId)
      if (attrs && attrs[RECORD_BLOCK_ATTR] === '1') {
        markRecordBlockInDom(blockId)
        return true
      }
    } catch (err) {
      console.warn('[siyuan-tomato] 标记记录块失败', err)
    }
    await new Promise((resolve) => {
      setTimeout(resolve, delayMs)
    })
  }
  return false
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
