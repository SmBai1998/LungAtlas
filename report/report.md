# 胸部 CT 肺结节影像报告示例

**公开病例 LIDC-IDRI-0068 · 仅供教学与科研**  
未经医师审核或签发，不能用于诊疗决策。

## 检查技术

胸部薄层 CT，共 261 层。层厚和层间距均为 1.25 mm，矩阵为 512 × 512，像素间距约 0.684 mm。

## 临床资料

本次未纳入临床病史、既往影像或病理资料，无法评价结节变化。

## 影像所见

双肺共选取 5 处结节影，右肺 2 处、左肺 3 处。体积等效直径约 4.7 至 11.1 mm。其中 N01 体积最大，估计位于右肺上叶，体积约 709.1 mm³，体积等效直径约 11.1 mm。

| 编号 | 肺叶定位（估计） | 轴位图像号 | 体积等效直径（mm） | 体积（mm³） |
|:--|:--|--:|--:|--:|
| N01 | 右肺上叶 | 46 | 11.1 | 709.1 |
| N02 | 左肺上叶 | 54 | 8.7 | 344.1 |
| N03 | 右肺下叶 | 105 | 7.3 | 206.8 |
| N04 | 左肺上叶 | 112 | 5.6 | 91.1 |
| N05 | 左肺下叶 | 142 | 4.7 | 54.3 |

图像号取自原始 DICOM 序列的 InstanceNumber，从头侧向足侧递增。编号按体积降序排列，与三维界面一致。[查看五处结节的局部图和多平面定位图](report.pdf)。

## 影像印象

双肺多发结节，性质待定。仅凭本次标注与测量，不能确定良恶性或病因。本例仅展示符合筛选条件的 5 处结节，未系统评估全胸，不能排除其他病灶。

## 复核建议

建议由放射科医师复核完整薄层 CT，逐一评估结节的密度、形态和边缘，并与既往影像比较。由接诊医师结合年龄、吸烟史、肿瘤病史及影像变化，判断是否需要复查或进一步检查。 [美国胸科医师学会肺结节评估指南](https://pmc.ncbi.nlm.nih.gov/articles/PMC3749714/)。

## 给患者的说明

“结节”描述的是影像上看到的小块阴影。看到几处阴影，不能直接判断是否患癌。可以带上以前的 CT 原片和报告，请医生逐一对照，了解哪些结节是新出现的、哪些有变化。 [美国胸科学会患者教育资料](https://site.thoracic.org/advocacy-patients/patient-resources/what-is-a-lung-nodule)。

## 测量方法与限制

仅纳入 4 位阅片医师均勾画的 5 组结节。去除 XML 外轮廓线上的像素后，逐个体素统计覆盖人数，将至少 3 位医师共同圈入的体素计入体积。等效直径指与该体积相同的球的直径，与原片长径不同。

体积 V 为入选体素数与单个体素体积的乘积，体积等效直径为 (6V/π) 的立方根。数值保留一位小数用于查对，显示位数不代表测量精度。阅片医师对边界的判断和合并方法均会影响结果。体积由原始网格上的体素计算，不受三维表面平滑影响。

肺叶位置由 TotalSegmentator 自动分割结果估计。N02 中心位于自动肺叶边界外，归属需结合原片复核。体积计算保留自动肺叶分割之外的结节标注。

本例的序列 UID 为 `1.3.6.1.4.1.14519.5.2.1.6279.6001.187108608022306504546286626125`。

## 资料与参考文献

CT 与 XML 标注来自 [TCIA 的 LIDC-IDRI 数据集](https://www.cancerimagingarchive.net/collection/lidc-idri/)，适用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。本例对影像作窗调节、裁切和重建，并合并标注、测量与标记位置。

Armato III SG, McLennan G, Bidaut L, McNitt-Gray MF, Meyer CR, Reeves AP, Zhao B, Aberle DR, Henschke CI, Hoffman EA, Kazerooni EA, MacMahon H, Van Beek EJR, Yankelevitz D, Biancardi AM, Bland PH, Brown MS, Engelmann RM, Laderach GE, Max D, Pais RC, Qing DPY, Roberts RY, Smith AR, Starkey A, Batra P, Caligiuri P, Farooqi A, Gladish GW, Jude CM, Munden RF, Petkovska I, Quint LE, Schwartz LH, Sundaram B, Dodd LE, Fenimore C, Gur D, Petrick N, Freymann J, Kirby J, Hughes B, Casteele AV, Gupte S, Sallam M, Heath MD, Kuhn MH, Dharaiya E, Burns R, Fryd DS, Salganicoff M, Anand V, Shreter U, Vastagh S, Croft BY, Clarke LP. [Data From LIDC-IDRI](https://doi.org/10.7937/K9/TCIA.2015.LO9QL9SX) [Data set]. The Cancer Imaging Archive, 2015. DOI 10.7937/K9/TCIA.2015.LO9QL9SX.

勾画方法参见 [Armato III SG 等，Medical Physics，2011](https://doi.org/10.1118/1.3528204)。肺叶分割参见 [Wasserthal J 等，Radiology: Artificial Intelligence，2023](https://doi.org/10.1148/ryai.230024)。
