
/**
 * Product 接口：定义画廊展示的作品数据结构
 */
export interface Product {
  id: string; // 内部唯一标识符
  archiveId: string; // 展示用编号，例如：N°001
  codeName: string; // 抽象作品名，例如：“无下限的苍蓝”
  title: string; // 副标题或原始名称，用于补充说明
  description: string; // 简短描述，用于列表展示
  fullDescription?: string; // 详细描述，用于模态框内的深入介绍
  imageUrl: string; // 主图 URL
  galleryImages?: string[]; // 细节图集，用于详情页展示更多角度
  tags: string[]; // 标签数组，例如：['华丽风', '角色印象']
  category: 'luxury' | 'atmosphere' | 'minimalist' | 'special'; // 作品分类
  craftParams: {
    size: string; // 尺寸信息
    time: string; // 制作周期
    techniques: string[]; // 使用的工艺技术列表
  };
  // 新增：用于“一键复刻”功能的预设配置，直接将作品参数加载进定制器
  presetConfig?: PresetConfig;
  isNew?: boolean; // 是否标记为新品
  
  // 新增：用于高级筛选和排序的字段
  date?: string; // ISO 格式日期字符串 (YYYY-MM-DD)
  primaryColor?: 'pink' | 'blue' | 'purple' | 'dark' | 'gold' | 'other'; // 主色调
  structure?: 'single' | 'double' | 'shaped'; // 结构类型：单层、双层、异形
}

/**
 * PresetConfig 接口：定义如何将一个现有作品复刻为订单配置
 */
export interface PresetConfig {
  sizeName: string; // 对应 PROCESS_CONTENT.sizes 中的名称
  fluidDesc: string; // 流沙配方的文字描述
  decorationMode: DecorationMode; // 装饰模式：套餐或自选
  packageName?: string; // 如果是套餐模式，对应套餐的名称
  addonNames?: string[]; // 如果是自选模式，对应已选的装饰/结构件名称列表
  estimatedPrice?: number; // 复刻此方案的预估参考价
}

/**
 * NavItem 接口：定义导航栏菜单项的结构
 */
export interface NavItem {
  label: string; // 导航链接显示的文字
  href: string; // 链接指向的锚点或 URL
  isButton?: boolean; // 是否渲染为按钮样式（如“召唤工坊主”）
  items?: NavItem[]; // 二级菜单项，用于下拉菜单
  action?: string; // 特殊动作标识符，例如 'consult' 触发咨询模态框
}

/**
 * ShowcaseItem 接口：定义社区返图（星辰回响）的数据结构
 */
export interface ShowcaseItem {
  id: number; // ID
  img: string; // 用户上传的作品照片
  author: string; // 用户昵称
  avatar?: string; // 用户头像
  comment: string; // 用户评价或定制故事
  tag: 'OFFICIAL' | 'STARFIRE'; // 来源标记：官方展示或用户星火奖
}

/**
 * DecorationMode 类型：定制路径的选择
 * - 'package': 主厨推荐模式（选择预设密度的套餐）
 * - 'custom': 自助餐模式（逐项挑选配件的深度定制）
 */
export type DecorationMode = 'package' | 'custom';

/**
 * DecorationPackage 接口：定义装饰套餐的属性
 */
export interface DecorationPackage {
  id: 'light' | 'standard' | 'heavy'; // 套餐等级标识
  name: string; // 套餐名称
  price: number; // 套餐附加费
  desc: string; // 套餐内容描述
  features: string[]; // 套餐包含的特性列表
}