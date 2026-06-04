/* ============================================================
   水果记录簿 (Fruit Diary) - 水果数据库
   20种预置水果完整数据（含平均重量用于热量换算）
   ============================================================ */

/**
 * 水果数据结构:
 * {
 *   id: string,           // 唯一标识（英文小写）
 *   name: string,         // 中文名称
 *   emoji: string,        // 图标emoji
 *   varieties: string[],  // 主要品种
 *   origins: string[],    // 主要产地
 *   nutrients: string[],  // 富含营养物质
 *   conflicts: string[],  // 相克/禁忌食物
 *   calories: number,     // 每100g热量(kcal)
 *   season: string[],     // 最佳食用季节（月份）
 *   averageWeight: number // 平均单果/单颗/单片的克数(g)
 *                         // 用于热量换算: 数量×平均重量÷100×每百克热量
 * }
 */

const FRUIT_LIBRARY = [
  // ========== 第一批：10种核心水果 ==========
  {
    id: 'blueberry',
    name: '蓝莓',
    emoji: '🫐',
    varieties: ['奥尼尔', '薄雾', '莱格西'],
    origins: ['云南', '山东', '贵州'],
    nutrients: ['花青素', '维生素C', '维生素K', '锰'],
    conflicts: ['牛奶（降低营养吸收）'],
    calories: 57,
    season: ['6月', '7月', '8月'],
    averageWeight: 2      // 1颗 ≈ 2g
  },
  {
    id: 'apple',
    name: '苹果',
    emoji: '🍎',
    varieties: ['红富士', '嘎啦', '金帅'],
    origins: ['山东', '陕西', '甘肃'],
    nutrients: ['膳食纤维', '维生素C', '果胶'],
    conflicts: ['海鲜（可能引起腹痛）'],
    calories: 52,
    season: ['9月', '10月', '11月'],
    averageWeight: 200    // 1个中等苹果 ≈ 200g
  },
  {
    id: 'banana',
    name: '香蕉',
    emoji: '🍌',
    varieties: ['香牙蕉', '大蕉', '粉蕉'],
    origins: ['广东', '广西', '海南'],
    nutrients: ['钾', '维生素B6', '维生素C'],
    conflicts: ['芋头', '红薯（易腹胀）'],
    calories: 89,
    season: ['全年'],
    averageWeight: 120    // 1根香蕉（可食部分）≈ 120g
  },
  {
    id: 'strawberry',
    name: '草莓',
    emoji: '🍓',
    varieties: ['章姬', '红颜', '甜查理'],
    origins: ['江苏', '安徽', '山东'],
    nutrients: ['维生素C', '叶酸', '锰'],
    conflicts: ['无特殊禁忌'],
    calories: 32,
    season: ['12月', '1月', '2月', '3月', '4月'],
    averageWeight: 20     // 1颗中等草莓 ≈ 20g
  },
  {
    id: 'orange',
    name: '橙子',
    emoji: '🍊',
    varieties: ['脐橙', '血橙', '冰糖橙'],
    origins: ['江西', '湖南', '四川'],
    nutrients: ['维生素C', '柠檬酸', '类黄酮'],
    conflicts: ['牛奶（影响消化）'],
    calories: 47,
    season: ['11月', '12月', '1月', '2月'],
    averageWeight: 180    // 1个中等橙子 ≈ 180g
  },
  {
    id: 'grape',
    name: '葡萄',
    emoji: '🍇',
    varieties: ['巨峰', '夏黑', '阳光玫瑰'],
    origins: ['新疆', '河北', '山东'],
    nutrients: ['花青素', '白藜芦醇', '钾'],
    conflicts: ['牛奶（可能腹泻）'],
    calories: 69,
    season: ['7月', '8月', '9月'],
    averageWeight: 10     // 1颗 ≈ 10g
  },
  {
    id: 'watermelon',
    name: '西瓜',
    emoji: '🍉',
    varieties: ['麒麟瓜', '黑美人', '早春红玉'],
    origins: ['广西', '海南', '宁夏'],
    nutrients: ['番茄红素', '维生素C', '瓜氨酸'],
    conflicts: ['无特殊禁忌'],
    calories: 30,
    season: ['6月', '7月', '8月'],
    averageWeight: 200    // 1片 ≈ 200g
  },
  {
    id: 'kiwi',
    name: '猕猴桃',
    emoji: '🥝',
    varieties: ['海沃德', '红阳', '黄金果'],
    origins: ['陕西', '四川', '河南'],
    nutrients: ['维生素C', '维生素E', '叶酸'],
    conflicts: ['牛奶（易腹泻）'],
    calories: 61,
    season: ['9月', '10月', '11月'],
    averageWeight: 80     // 1个 ≈ 80g
  },
  {
    id: 'cherry',
    name: '樱桃',
    emoji: '🍒',
    varieties: ['美早', '红灯', '萨米脱'],
    origins: ['山东', '辽宁', '陕西'],
    nutrients: ['铁', '花青素', '褪黑素'],
    conflicts: ['无特殊禁忌'],
    calories: 50,
    season: ['5月', '6月'],
    averageWeight: 8      // 1颗 ≈ 8g
  },
  {
    id: 'mango',
    name: '芒果',
    emoji: '🥭',
    varieties: ['台农', '金煌', '象牙芒'],
    origins: ['海南', '广西', '四川'],
    nutrients: ['维生素A', '维生素C', '叶酸'],
    conflicts: ['海鲜', '大蒜（易过敏）'],
    calories: 60,
    season: ['4月', '5月', '6月', '7月'],
    averageWeight: 250    // 1个中等芒果（可食部分）≈ 250g
  },

  // ========== 第二批：10种扩展水果 ==========
  {
    id: 'pineapple',
    name: '菠萝',
    emoji: '🍍',
    varieties: ['巴厘', '卡因', '台农17号'],
    origins: ['海南', '广东', '台湾'],
    nutrients: ['维生素C', '锰', '菠萝蛋白酶'],
    conflicts: ['牛奶（可能腹痛）', '鸡蛋（影响消化）'],
    calories: 41,
    season: ['4月', '5月', '6月'],
    averageWeight: 150    // 1片 ≈ 150g
  },
  {
    id: 'peach',
    name: '桃子',
    emoji: '🍑',
    varieties: ['水蜜桃', '黄桃', '油桃'],
    origins: ['江苏', '浙江', '山东'],
    nutrients: ['维生素A', '维生素C', '钾'],
    conflicts: ['无特殊禁忌'],
    calories: 39,
    season: ['6月', '7月', '8月'],
    averageWeight: 200    // 1个 ≈ 200g
  },
  {
    id: 'pear',
    name: '梨',
    emoji: '🍐',
    varieties: ['雪花梨', '鸭梨', '丰水梨'],
    origins: ['河北', '山东', '安徽'],
    nutrients: ['膳食纤维', '维生素C', '铜'],
    conflicts: ['螃蟹（可能腹泻）'],
    calories: 51,
    season: ['8月', '9月', '10月'],
    averageWeight: 250    // 1个 ≈ 250g
  },
  {
    id: 'lemon',
    name: '柠檬',
    emoji: '🍋',
    varieties: ['尤力克', '香水柠檬', '北京柠檬'],
    origins: ['四川', '云南', '广西'],
    nutrients: ['维生素C', '柠檬酸', '类黄酮'],
    conflicts: ['无特殊禁忌'],
    calories: 29,
    season: ['全年'],
    averageWeight: 80     // 1个 ≈ 80g
  },
  {
    id: 'coconut',
    name: '椰子',
    emoji: '🥥',
    varieties: ['香水椰子', '金椰子', '青椰子'],
    origins: ['海南', '广东', '云南'],
    nutrients: ['钾', '镁', '中链脂肪酸'],
    conflicts: ['无特殊禁忌'],
    calories: 241,
    season: ['全年'],
    averageWeight: 400    // 1个椰子可食部分 ≈ 400g
  },
  {
    id: 'pomegranate',
    name: '石榴',
    emoji: '🫐',
    varieties: ['突尼斯软籽', '泰山红', '大红甜'],
    origins: ['新疆', '陕西', '四川'],
    nutrients: ['抗氧化剂', '维生素C', '维生素K'],
    conflicts: ['无特殊禁忌'],
    calories: 83,
    season: ['9月', '10月', '11月'],
    averageWeight: 300    // 1个 ≈ 300g
  },
  {
    id: 'mangosteen',
    name: '山竹',
    emoji: '🟤',
    varieties: ['油竹', '花竹', '沙竹'],
    origins: ['泰国进口', '海南', '广西'],
    nutrients: ['山酮素', '维生素C', '膳食纤维'],
    conflicts: ['西瓜（易腹泻）'],
    calories: 73,
    season: ['5月', '6月', '7月', '8月'],
    averageWeight: 65     // 1个 ≈ 65g
  },
  {
    id: 'dragonfruit',
    name: '火龙果',
    emoji: '🐉',
    varieties: ['红心火龙果', '白心火龙果', '黄皮火龙果'],
    origins: ['海南', '广西', '广东'],
    nutrients: ['维生素C', '膳食纤维', '花青素'],
    conflicts: ['无特殊禁忌'],
    calories: 55,
    season: ['5月', '6月', '7月', '8月', '9月', '10月'],
    averageWeight: 350    // 1个 ≈ 350g
  },
  {
    id: 'cantaloupe',
    name: '哈密瓜',
    emoji: '🍈',
    varieties: ['西州蜜', '东湖瓜', '伽师瓜'],
    origins: ['新疆', '甘肃', '内蒙古'],
    nutrients: ['维生素A', '维生素C', '钾'],
    conflicts: ['无特殊禁忌'],
    calories: 34,
    season: ['7月', '8月', '9月'],
    averageWeight: 200    // 1片 ≈ 200g
  },
  {
    id: 'persimmon',
    name: '柿子',
    emoji: '🟠',
    varieties: ['磨盘柿', '甜柿', '火晶柿'],
    origins: ['陕西', '河北', '山东'],
    nutrients: ['维生素A', '维生素C', '锰'],
    conflicts: ['螃蟹（可能形成胃石）', '红薯（易腹胀）', '海鲜（影响消化）'],
    calories: 71,
    season: ['10月', '11月', '12月'],
    averageWeight: 180    // 1个 ≈ 180g
  }
];

/**
 * 将水果数组转为按名称索引的 Map，方便快速查找
 */
const FRUIT_MAP = new Map(FRUIT_LIBRARY.map(f => [f.name, f]));

/**
 * 获取所有水果名称列表（用于搜索/下拉）
 */
function getFruitNames() {
  return FRUIT_LIBRARY.map(f => f.name);
}

/**
 * 根据名称获取水果对象
 * @param {string} name - 水果名称
 * @returns {object|null} 水果数据对象
 */
function getFruitByName(name) {
  return FRUIT_MAP.get(name) || null;
}

/**
 * 根据ID获取水果对象
 * @param {string} id - 水果ID
 * @returns {object|null} 水果数据对象
 */
function getFruitById(id) {
  return FRUIT_LIBRARY.find(f => f.id === id) || null;
}

/**
 * 模糊搜索水果
 * @param {string} query - 搜索关键词
 * @returns {object[]} 匹配的水果列表
 */
function searchFruits(query) {
  if (!query || !query.trim()) return FRUIT_LIBRARY;
  const q = query.trim().toLowerCase();
  return FRUIT_LIBRARY.filter(f =>
    f.name.includes(q) ||
    f.varieties.some(v => v.toLowerCase().includes(q)) ||
    f.origins.some(o => o.toLowerCase().includes(q)) ||
    f.nutrients.some(n => n.toLowerCase().includes(q))
  );
}
