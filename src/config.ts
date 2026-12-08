import { SELF } from '@libmedia/common/constant'
import { support, browser, os } from '@libmedia/common'

const ENV: {
  CHEAP_DISABLE_THREAD: boolean
  CHEAP_HEAP_INITIAL: number
  CHEAP_HEAP_MAXIMUM: number
} = defined(ENV_NODE) ? process.env : SELF

/**
 * 是否使用多线程
 */
export const USE_THREADS = defined(ENABLE_THREADS) && (support.thread || defined(ENV_NODE)) && !ENV.CHEAP_DISABLE_THREAD

/**
 * 栈地址对齐
 * 栈地址至少是 16 字节对齐，因为 wasm 的基本类型中最大是 v128 16 字节
 */
export let STACK_ALIGNMENT = 16

/**
 * 栈大小，应为 STACK_ALIGNMENT 的整数倍
 */
export let STACK_SIZE = 1024 * 1024

/**
 * 堆保留段，可用于静态数据区分配
 */
export const HEAP_OFFSET = 1024

/**
 * 堆初始大小
 */
export const HEAP_INITIAL: uint32 = (ENV.CHEAP_HEAP_INITIAL ?? defined(CHEAP_HEAP_INITIAL))

/**
 * iOS 18 以下和共享内存分配失败降级时的堆最大大小
 */
export const HEAP_MAXIMUM_FALLBACK: uint32 = 8192

/**
 * 堆最大大小
 * ios safari 17 及以下 对最大值有限制，太大分配不出来
 * iOS 18 之前真机 WebKit 的 Primitive Gigacage 只有 2GB，共享内存需要按最大值一次性预留地址空间，
 * 最大值为 4GB 时 new WebAssembly.Memory 直接抛 Out of memory，iOS 18 起 Gigacage 扩到 16GB
 */
export let HEAP_MAXIMUM: uint32 = ENV.CHEAP_HEAP_MAXIMUM
  ?? (USE_THREADS && (os.ios && !browser.checkVersion(os.version, '18', true))
    ? HEAP_MAXIMUM_FALLBACK
    : (defined(WASM_64)
      // 64 位最大 16GB
      ? 262144
      // 32 位最大 4GB
      : 65536
    )
  )

/**
 * 修改堆最大大小
 * 主线程创建堆失败降级时使用，同步到 SELF 上让之后创建的子线程拿到相同的值
 */
export function setHeapMaximum(maximum: uint32) {
  HEAP_MAXIMUM = maximum
  if (!defined(ENV_NODE)) {
    (SELF as any).CHEAP_HEAP_MAXIMUM = maximum
  }
}
