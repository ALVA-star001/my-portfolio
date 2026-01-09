import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { DISCOUNT_CODES, PROCESS_CONTENT } from '../content';
import { isComplexPrice } from '../utils/price';
import { DecorationMode, DecorationPackage, PresetConfig } from '../types';

/**
 * 【数据结构定义区】
 * 这里像是在写“填表说明”，规定了订单里的每一项信息应该长什么样。
 */

// 每一个订单项目的基础信息
export interface OrderItem {
  category: string; // 属于哪一类（比如：零件、外观、包装）
  name: string;     // 名字
  priceStr: string; // 显示给用户看的文字价格，比如 "73r"
  price: number;    // 真正用来算账的数字价格，比如 73
  multiplier?: number; // 倍率。比如双层流麻，价格要乘以 2
}

// 尺寸信息
export interface SizeItem extends OrderItem {
  isSmallSize: boolean; // 是否是小尺寸（小尺寸有半价福利）
}

// 加急选项
export interface RushItem {
  id: string;
  name: string;
  multiplier: number; // 加急费比例，比如 0.1 代表加收 10%
  feeStr: string;
}

// 包装选项
export interface PackagingItem {
  title: string;
  price: number;
  tag: string;
}

// 流沙配方选项
export interface FluidSelection {
  strategyId: 'buddha' | 'self' | 'surprise' | 'blindbox'; // 方案ID
  strategyTitle: string; // 方案标题
  description: string;   // 方案描述
  materials?: string[]; // 自选的材料列表
  note?: string; // 顾客的特别备注
}

// 优惠券规则
export interface DiscountRule {
  code: string; // 优惠码
  type: 'percent' | 'fixed' | 'threshold'; // 优惠类型：打折、减固定金额、满减
  value: number; // 优惠的数值
  threshold?: number; // 满减的门槛
  exclusive: boolean; // 是否不能和其他券一起用
  label: string; // 显示的名字
  tag: string; // 标签
}

/**
 * 【计算结果明细】
 * 这个结构记录了算账的每一个步骤，方便在结账时列出清单。
 */
interface BreakdownDetails {
  baseTotal: number;           // 基础费
  craftMultiplier: number;     // 工艺倍数
  rawAddonsTotal: number;      // 零件原始总价
  addonDiscountMultiplier: number; // 零件折扣比例
  addonTotal: number;          // 零件折后总价
  subTotal: number;            // 还没算加急和包装前的总计
  discountAmount: number;      // 优惠券省了多少钱
  rushFeeAmount: number;       // 加急费是多少
  packagingFee: number;        // 包装费是多少
  thresholdErrors: string[];   // 报错信息（比如满减还没够钱）
  totalSavings: number;        // 这一单总共省了多少钱
}

// 给用户显示的通知信息
interface Notification {
  type: 'success' | 'error' | 'info';
  message: string;
}

/**
 * 【上下文接口定义】
 * 这里定义了“大脑”对外提供的所有功能。
 */
interface OrderContextType {
  // 所有的状态变量（存储顾客选了什么）
  selectedSize: SizeItem | null;
  selectedAddons: OrderItem[];
  selectedRush: RushItem | null;
  selectedPackaging: PackagingItem | null;
  selectedFluid: FluidSelection | null;
  
  decorationMode: DecorationMode; // 套餐模式还是自选模式
  selectedDecorationPackage: DecorationPackage | null;
  decorationNote: string; 

  appliedDiscounts: DiscountRule[]; // 已用的优惠券
  isModalOpen: boolean; // 结账弹窗开没开
  consultationMode: boolean; // 是不是在咨询模式
  discountNotification: Notification | null; // 优惠券提示

  // 所有的操作函数（改变选中的东西）
  selectSize: (item: any) => void;
  toggleAddon: (category: string, name: string, priceStr: string, priceNum: number, multiplier?: number) => void;
  removeAddon: (category: string, name: string) => void;
  clearAddons: () => void;
  selectRush: (item: any) => void;
  selectPackaging: (item: any) => void;
  selectFluid: (fluid: FluidSelection | null) => void;
  
  setDecorationMode: (mode: DecorationMode) => void;
  selectDecorationPackage: (pkg: DecorationPackage | null) => void;
  setDecorationNote: (note: string) => void;

  clearOrder: () => void; // 一键重置
  loadPreset: (config: PresetConfig) => void; // 加载作品模板
  addDiscount: (code: string) => void; // 填优惠码
  removeDiscount: (code: string) => void;
  setConsultationMode: (mode: boolean) => void;
  toggleModal: (isOpen: boolean) => void;
  clearNotification: () => void;
  
  // 计算出来的结果（不用手动改，会自动变）
  breakdown: BreakdownDetails;
  finalPrice: number;
  hasComplexItems: boolean; // 是否包含需要问价的东西
}

// 创建一个“数据大礼包”容器
const OrderContext = createContext<OrderContextType | undefined>(undefined);

/**
 * 【OrderProvider 组件】
 * 这就是那个“计算器大脑”。它包裹在整个网页外面，
 * 记录着所有顾客的选择，并实时算出价格。
 */
export const OrderProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // --- 第一步：定义状态 (useState) ---
  // useState 就像一个个小抽屉，用来存放顾客选中的数据。
  const [selectedSize, setSelectedSize] = useState<SizeItem | null>(null); // 选中的尺寸
  const [selectedAddons, setSelectedAddons] = useState<OrderItem[]>([]); // 选中的配件列表
  const [selectedRush, setSelectedRush] = useState<RushItem | null>(null); // 选中的加急档位
  const [selectedPackaging, setSelectedPackaging] = useState<PackagingItem | null>(null); // 选中的包装
  const [selectedFluid, setSelectedFluid] = useState<FluidSelection | null>(null); // 选中的流沙配方
  
  const [decorationMode, setDecorationMode] = useState<DecorationMode>('package'); // 装饰模式
  const [selectedDecorationPackage, setSelectedDecorationPackage] = useState<DecorationPackage | null>(null); // 选中的套餐
  const [decorationNote, setDecorationNote] = useState<string>(''); // 备注

  const [appliedDiscounts, setAppliedDiscounts] = useState<DiscountRule[]>([]); // 填好的优惠码
  const [isModalOpen, setIsModalOpen] = useState(false); // 结算窗开关
  const [consultationMode, setConsultationMode] = useState(false); // 咨询模式开关
  const [discountNotification, setDiscountNotification] = useState<Notification | null>(null); // 优惠码提示信息

  const clearNotification = () => setDiscountNotification(null);

  /**
   * --- 业务逻辑：添加优惠券 ---
   */
  const addDiscount = (codeStr: string) => {
    const code = codeStr.trim().toUpperCase(); // 把输入的代码转成大写
    if (!code) return;

    if (appliedDiscounts.find(d => d.code === code)) {
      setDiscountNotification({ type: 'info', message: '这个优惠码已经使用啦' });
      return;
    }

    const rule = DISCOUNT_CODES.find(d => d.code === code) as DiscountRule | undefined;
    if (!rule) {
      setDiscountNotification({ type: 'error', message: '无效的优惠码' });
      return;
    }

    // 检查这个券是不是“霸王券”（不可叠加）
    if (rule.exclusive) {
      setAppliedDiscounts([rule]); // 替换掉所有其他的券
      setDiscountNotification({ type: 'success', message: `大额优惠券不可叠加哦~ 已为您替换为: ${rule.label}` });
    } else {
      const hasExclusive = appliedDiscounts.some(d => d.exclusive);
      if (hasExclusive) {
        setDiscountNotification({ type: 'error', message: '当前已使用互斥优惠，无法叠加小红包' });
        return;
      }
      setAppliedDiscounts(prev => [...prev, rule]); // 没冲突就加上
      setDiscountNotification({ type: 'success', message: `成功添加优惠: ${rule.label}` });
    }
  };

  const removeDiscount = (code: string) => {
    setAppliedDiscounts(prev => prev.filter(d => d.code !== code));
    setDiscountNotification(null);
  };

  /**
   * --- 核心逻辑：计价器 (useMemo) ---
   * useMemo 意味着：只有当选中的东西变了，它才会重新算账。
   * 这能让网页运行得非常快，不会重复计算。
   */
  const priceCalculation = useMemo(() => {
    // 1. 算基础价
    const basePrice = selectedSize ? selectedSize.price : 0;
    
    let craftMultiplier = 1;
    let rawAddonsTotal = 0;

    // 2. 根据模式算配件价格
    if (decorationMode === 'package') {
      // 套餐模式：直接加套餐费
      craftMultiplier = 1;
      rawAddonsTotal = selectedDecorationPackage ? selectedDecorationPackage.price : 0;
    } else {
      // 自选模式：找出最大的结构倍数，并累加所有配件单价
      const structureItems = selectedAddons.filter(item => item.category === 'Structure');
      const maxMultiplier = structureItems.reduce((max, item) => Math.max(max, item.multiplier || 1), 1);
      
      craftMultiplier = maxMultiplier;
      rawAddonsTotal = selectedAddons.reduce((sum, item) => sum + item.price, 0);
    }

    const baseTotal = basePrice * craftMultiplier;

    // 3. 处理福利：小尺寸配件半价
    let addonDiscountMultiplier = 1;
    if (selectedSize?.isSmallSize) {
        if (decorationMode === 'package' && selectedDecorationPackage?.id === 'light') {
            addonDiscountMultiplier = 0; // 轻装饰套餐直接免费
        } else {
            addonDiscountMultiplier = 0.5; // 其他配件半价
        }
    } else {
        addonDiscountMultiplier = 1; // 正常尺寸不打折
    }
    
    const addonTotal = rawAddonsTotal * addonDiscountMultiplier;
    const addonSavings = rawAddonsTotal - addonTotal; // 记下省了多少钱

    // 4. 计算阶段性总计
    const preDiscountTotal = baseTotal + addonTotal;
    
    // 5. 套用优惠券逻辑
    let subTotal = preDiscountTotal;
    const thresholdErrors: string[] = [];

    // 先算打折，再算固定减免，最后算满减（对用户最划算的顺序）
    const sortedDiscounts = [...appliedDiscounts].sort((a, b) => {
        const order = { percent: 1, fixed: 2, threshold: 3 };
        return order[a.type] - order[b.type];
    });

    sortedDiscounts.forEach(d => {
        const currentTotal = subTotal;
        if (d.type === 'percent') {
            subTotal = currentTotal * d.value;
        } else if (d.type === 'fixed') {
            subTotal = Math.max(0, currentTotal - d.value);
        } else if (d.type === 'threshold') {
            if (currentTotal >= (d.threshold || 0)) {
                subTotal = Math.max(0, currentTotal - d.value);
            } else {
                thresholdErrors.push(`还差 ¥${Math.floor((d.threshold || 0) - currentTotal)} 才能用【${d.label}】哦`);
            }
        }
    });

    // 6. 算加急费（按优惠后的总价算比例）
    const rushMultiplier = selectedRush ? selectedRush.multiplier : 0;
    const rushFeeAmount = Math.ceil(subTotal * rushMultiplier);

    // 7. 算包装费
    const packagingFee = selectedPackaging ? selectedPackaging.price : 0;

    // 8. 汇总所有数据
    const actualDiscountAmount = preDiscountTotal - subTotal;
    const totalSavings = addonSavings + actualDiscountAmount;
    const finalPrice = Math.floor(subTotal + rushFeeAmount + packagingFee);

    return {
      breakdown: {
        baseTotal,
        craftMultiplier,
        rawAddonsTotal,
        addonDiscountMultiplier,
        addonTotal,
        subTotal,
        discountAmount: actualDiscountAmount,
        rushFeeAmount,
        packagingFee,
        thresholdErrors,
        totalSavings
      },
      finalPrice
    };
  }, [selectedSize, selectedAddons, decorationMode, selectedDecorationPackage, selectedRush, selectedPackaging, appliedDiscounts]);

  /**
   * --- 逻辑：检查是否有“询价项” ---
   * 某些工艺价格是不固定的（比如“基础价x2”），
   * 我们需要找出这些项，在界面上提醒用户。
   */
  const hasComplexItems = useMemo(() => {
    if (selectedSize && isComplexPrice(selectedSize.priceStr)) return true;
    if (selectedAddons.some(addon => isComplexPrice(addon.priceStr))) return true;
    if (selectedRush && isComplexPrice(selectedRush.feeStr)) return true;
    return false;
  }, [selectedSize, selectedAddons, selectedRush]);

  /**
   * --- 所有的“动作”函数 ---
   * 这些函数会被按钮点击触发，用来修改上面定义的那些抽屉（状态）。
   */
  
  // 选择尺寸
  const selectSize = (item: any) => {
    setSelectedSize({
      category: 'Size',
      name: item.name,
      priceStr: item.price,
      price: item.priceNum,
      isSmallSize: item.isSmallSize || false
    });
    if (consultationMode) setConsultationMode(false); // 选了标准尺寸，就关闭纯咨询模式
  };

  // 勾选或取消配件
  const toggleAddon = (category: string, name: string, priceStr: string, priceNum: number, multiplier?: number) => {
    setSelectedAddons(prev => {
      const exists = prev.find(item => item.name === name && item.category === category);
      if (exists) {
        return prev.filter(item => item !== exists); // 选过了就删掉
      } else {
        return [...prev, { category, name, priceStr, price: priceNum, multiplier }]; // 没选过就加上
      }
    });
    if (consultationMode) setConsultationMode(false);
  };

  const removeAddon = (category: string, name: string) => {
    setSelectedAddons(prev => prev.filter(item => !(item.name === name && item.category === category)));
  };

  const clearAddons = () => {
    setSelectedAddons([]);
  };

  // 选择加急
  const selectRush = (item: any) => {
    if (!item) {
        setSelectedRush(null);
        return;
    }
    if (selectedRush?.name === item.name) {
      setSelectedRush(null); // 点同一个就取消
    } else {
      setSelectedRush({
        id: item.id,
        name: item.name,
        multiplier: item.multiplier,
        feeStr: item.fee
      });
    }
  };

  // 选择包装
  const selectPackaging = (item: any) => {
    setSelectedPackaging({
      title: item.title,
      price: item.priceNum,
      tag: item.tag
    });
  };

  // 选择流沙配方
  const selectFluid = (fluid: FluidSelection | null) => {
    setSelectedFluid(fluid);
  };

  const selectDecorationPackage = (pkg: DecorationPackage | null) => {
    setSelectedDecorationPackage(pkg);
  };

  // 重置订单
  const clearOrder = () => {
    setSelectedSize(null);
    setSelectedAddons([]);
    setSelectedDecorationPackage(null);
    setDecorationMode('package');
    setDecorationNote('');
    setSelectedRush(null);
    setSelectedPackaging(null);
    setSelectedFluid(null);
    setAppliedDiscounts([]);
    setConsultationMode(false);
    setDiscountNotification(null);
  };
  
  /**
   * 逻辑：加载作品模板 (Preset)
   * 就像在餐厅说“我要一份和他一样的”，一键填好表单。
   */
  const loadPreset = (config: PresetConfig) => {
    clearOrder();
    
    // 匹配尺寸
    const sizeItem = PROCESS_CONTENT.sizes.find(s => s.name === config.sizeName);
    if (sizeItem) selectSize(sizeItem);

    // 匹配流沙
    selectFluid({
        strategyId: 'buddha',
        strategyTitle: '佛系选',
        description: '同款复刻',
        note: config.fluidDesc
    });

    // 匹配模式
    setDecorationMode(config.decorationMode);

    if (config.decorationMode === 'package' && config.packageName) {
        const pkg = PROCESS_CONTENT.packages.find(p => p.name === config.packageName);
        if (pkg) selectDecorationPackage(pkg as any);
    } 
    else if (config.decorationMode === 'custom' && config.addonNames) {
        config.addonNames.forEach(name => {
             const allCats = PROCESS_CONTENT.customCategories;
             let found = false;
             
             const structItem = allCats.structure.items.find(i => i.name === name);
             if (structItem) {
                 toggleAddon('Structure', structItem.name, structItem.price, structItem.priceNum, structItem.multiplier);
                 found = true;
             }

             if (!found) {
                 const enhanceItem = allCats.enhancement.items.find(i => i.name === name);
                 if (enhanceItem) {
                     toggleAddon('Visual Effect', enhanceItem.name, enhanceItem.price, enhanceItem.priceNum);
                     found = true;
                 }
             }

             if (!found) {
                 const extItem = allCats.external.items.find(i => i.name === name);
                 if (extItem) {
                     let cat = 'External';
                     if (name === '立体拼贴') cat = 'Collage';
                     if (name === '巴洛克堆叠') cat = 'Baroque';
                     toggleAddon(cat, extItem.name, extItem.price, extItem.priceNum);
                 }
             }
        });
    }
  };

  /**
   * --- 渲染：把大礼包发下去 ---
   * 把上面定义的所有状态和函数，通过 Context 传递给所有的子组件。
   */
  return (
    <OrderContext.Provider value={{
      selectedSize,
      selectedAddons,
      selectedRush,
      selectedPackaging,
      selectedFluid,
      
      decorationMode,
      selectedDecorationPackage,
      decorationNote,

      appliedDiscounts,
      isModalOpen,
      consultationMode,
      discountNotification,
      
      selectSize,
      toggleAddon,
      removeAddon,
      clearAddons,
      selectRush,
      selectPackaging,
      selectFluid,
      
      setDecorationMode,
      selectDecorationPackage,
      setDecorationNote,
      
      clearOrder,
      loadPreset,
      addDiscount,
      removeDiscount,
      setConsultationMode,
      toggleModal: setIsModalOpen,
      clearNotification,
      
      breakdown: priceCalculation.breakdown,
      finalPrice: priceCalculation.finalPrice,
      hasComplexItems
    }}>
      {children}
    </OrderContext.Provider>
  );
};

// 导出一个好用的钩子，让别的组件能轻松拿到这个“礼包”
export const useOrder = () => {
  const context = useContext(OrderContext);
  if (context === undefined) {
    throw new Error('useOrder must be used within an OrderProvider');
  }
  return context;
};