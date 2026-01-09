
/**
 * 价格解析工具函数：将带有单位或符号的字符串转换为纯数字。
 * 
 * 作用：
 * 在工坊的配置单中，价格通常以 "73r"、"+15r" 或 "¥83" 的形式存在。
 * 该函数负责剔除这些干扰字符，提取出可用于数学运算的数值。
 * 
 * @param priceStr 包含价格信息的字符串（如 "73r", "+15r", "¥83"）
 * @returns 提取出的数值。如果无法提取（如“需询价”），则返回 0。
 */
export const parsePrice = (priceStr: string): number => {
  if (!priceStr) return 0;

  /**
   * 正则表达式解释：/[rR\+¥\s]/g
   * - rR: 匹配大小写的字母 r（工坊习惯用 r 代表元）
   * - \+: 匹配加号
   * - ¥: 匹配人民币符号
   * - \s: 匹配任何空白字符（空格、制表符等）
   * - /g: 全局匹配，替换掉字符串中出现的所有这些符号
   */
  const cleanStr = priceStr.replace(/[rR\+¥\s]/g, '');
  
  // 将清洗后的字符串尝试转换为浮点数
  const num = parseFloat(cleanStr);
  
  /**
   * 复杂计价处理：
   * 如果字符串是“基础价 x 2”或“根据构图决定”，parseFloat 会返回 NaN（非数字）。
   * 为了保证购物车总价累加不崩溃，对于这类无法直接计算的项，暂时返回 0。
   */
  if (isNaN(num)) {
    return 0;
  }
  return num;
};

/**
 * 复杂计价判定函数：判断一个价格项是否需要人工干预或特殊逻辑。
 * 
 * 作用：
 * 某些工艺（如双层流麻）的计价不是固定值，而是动态倍率（如“基础价 x 2”）。
 * UI 需要识别出这些项目，并在结算条上显示“含待询项”的提示标签。
 * 
 * @param priceStr 价格字符串
 * @returns boolean 如果该项无法直接转换为数字，则返回 true，表示这是一个“复杂项”。
 */
export const isComplexPrice = (priceStr: string): boolean => {
  if (!priceStr) return false;
  
  // 同样先执行字符串清洗逻辑
  const cleanStr = priceStr.replace(/[rR\+¥\s]/g, '');
  const num = parseFloat(cleanStr);
  
  /**
   * 判定逻辑：
   * 如果清洗后仍然无法转换为有效数字（例如字符串是 "Ask for price" 或 "Double"），
   * 则认为该项目具有复杂的计价逻辑，需要后续通过 multiplier 倍率或人工核价处理。
   */
  return isNaN(num);
};