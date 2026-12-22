import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Product } from '../catalogs/product.entity';
import { ProductCategory } from '../catalogs/product-category.enum';
import {
  CreateInventoryDto,
  InventoryBagLineDto,
  CreateInventoryRollDto,
  CreateInventorySupplyDto,
  InventoryRollLineDto,
  InventorySupplyLineDto,
  UpdateInventoryDto,
  UpdateInventoryRollDto,
  UpdateInventorySupplyDto
} from './dto/inventory.dto';
import { InventoryQueryDto } from './dto/inventory-query.dto';
import { InventoryBagLine } from './inventory-bag-line.entity';
import { InventoryRollLine } from './inventory-roll-line.entity';
import {
  INVENTORY_ROLL_CATEGORIES,
  InventoryRollCategory
} from './inventory-roll-category.enum';
import { InventoryRoll } from './inventory-roll.entity';
import { InventorySupplyLine } from './inventory-supply-line.entity';
import { InventorySupply } from './inventory-supply.entity';
import { Inventory } from './inventory.entity';
import { User } from '../users/user.entity';

export interface InventoryActor {
  id: number;
  username: string;
}

@Injectable()
export class InventoryService {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(Inventory)
    private readonly inventoryRepository: Repository<Inventory>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>
  ) {}

  async findRolls(activeOnly: boolean): Promise<InventoryRoll[]> {
    const products = await this.productRepository.find({
      where: {
        category: ProductCategory.ROLLO,
        ...(activeOnly && { activo: true })
      },
      order: { nombre: 'ASC', anchoCm: 'ASC' }
    });
    return products.map((product) => this.toInventoryRoll(product));
  }

  async createRoll(dto: CreateInventoryRollDto): Promise<InventoryRoll> {
    const nombre = this.requireText(dto.nombre, 'El nombre del rollo es obligatorio.');
    const existing = await this.productRepository.findOne({
      where: { nombre, anchoCm: dto.anchoCm, category: ProductCategory.ROLLO }
    });
    if (existing) {
      throw new ConflictException('Ya existe un rollo con ese nombre y medida.');
    }

    const product = await this.productRepository.save(this.productRepository.create({
      nombre,
      anchoCm: dto.anchoCm,
      rollCategory: dto.category,
      consumoPromedioSemanal: dto.consumoPromedioSemanal,
      category: ProductCategory.ROLLO
    }));
    return this.toInventoryRoll(product);
  }

  async updateRoll(id: number, dto: UpdateInventoryRollDto): Promise<InventoryRoll> {
    const product = await this.productRepository.findOne({
      where: { id, category: ProductCategory.ROLLO }
    });
    if (!product) {
      throw new NotFoundException(`Rollo ${id} no encontrado.`);
    }

    const nombre = dto.nombre === undefined
      ? product.nombre
      : this.requireText(dto.nombre, 'El nombre del rollo es obligatorio.');
    const anchoCm = dto.anchoCm ?? product.anchoCm;
    if (typeof anchoCm !== 'number') {
      throw new BadRequestException('El ancho del rollo debe estar configurado.');
    }
    const duplicate = await this.productRepository.findOne({
      where: { nombre, anchoCm, category: ProductCategory.ROLLO }
    });
    if (duplicate && duplicate.id !== id) {
      throw new ConflictException('Ya existe un rollo con ese nombre y medida.');
    }

    product.nombre = nombre;
    product.anchoCm = anchoCm;
    if (dto.category !== undefined) {
      product.rollCategory = dto.category;
    }
    if (dto.consumoPromedioSemanal !== undefined) {
      product.consumoPromedioSemanal = dto.consumoPromedioSemanal;
    }
    if (dto.activo !== undefined) {
      product.activo = dto.activo;
    }

    return this.toInventoryRoll(await this.productRepository.save(product));
  }

  async findSupplies(activeOnly: boolean): Promise<InventorySupply[]> {
    const products = await this.productRepository.find({
      where: {
        category: ProductCategory.INSUMO_ADICIONAL,
        ...(activeOnly && { activo: true })
      },
      order: { nombre: 'ASC' }
    });
    return products.map((product) => this.toInventorySupply(product));
  }

  async findBags(activeOnly: boolean) {
    const products = await this.productRepository.find({
      where: {
        category: ProductCategory.BOLSA,
        ...(activeOnly && { activo: true })
      },
      order: { nombre: 'ASC' }
    });
    return products.map((product) => this.toInventoryBag(product));
  }

  async createSupply(dto: CreateInventorySupplyDto): Promise<InventorySupply> {
    const nombre = this.requireText(dto.nombre, 'El nombre del insumo es obligatorio.');
    const unidad = this.requireText(dto.unidad, 'La unidad del insumo es obligatoria.');
    if (await this.productRepository.findOne({
      where: { nombre, category: ProductCategory.INSUMO_ADICIONAL }
    })) {
      throw new ConflictException('Ya existe un insumo con ese nombre.');
    }

    const product = await this.productRepository.save(this.productRepository.create({
      nombre,
      category: ProductCategory.INSUMO_ADICIONAL,
      unidad
    }));
    return this.toInventorySupply(product);
  }

  async updateSupply(id: number, dto: UpdateInventorySupplyDto): Promise<InventorySupply> {
    const product = await this.productRepository.findOne({
      where: { id, category: ProductCategory.INSUMO_ADICIONAL }
    });
    if (!product) {
      throw new NotFoundException(`Insumo ${id} no encontrado.`);
    }

    if (dto.nombre !== undefined) {
      const nombre = this.requireText(dto.nombre, 'El nombre del insumo es obligatorio.');
      const duplicate = await this.productRepository.findOne({
        where: { nombre, category: ProductCategory.INSUMO_ADICIONAL }
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException('Ya existe un insumo con ese nombre.');
      }
      product.nombre = nombre;
    }
    if (dto.unidad !== undefined) {
      product.unidad = this.requireText(dto.unidad, 'La unidad del insumo es obligatoria.');
    }
    if (dto.activo !== undefined) {
      product.activo = dto.activo;
    }

    return this.toInventorySupply(await this.productRepository.save(product));
  }

  async findAll({ from, to }: InventoryQueryDto): Promise<Inventory[]> {
    if (from && to && new Date(from).getTime() > new Date(to).getTime()) {
      throw new BadRequestException('La fecha inicial no puede ser posterior a la fecha final.');
    }

    const query = this.inventoryRepository
      .createQueryBuilder('inventory')
      .leftJoinAndSelect('inventory.rollLines', 'rollLine')
      .leftJoinAndSelect('inventory.supplyLines', 'supplyLine')
      .leftJoinAndSelect('inventory.bagLines', 'bagLine')
      .orderBy('inventory.fecha', 'DESC')
      .addOrderBy('inventory.id', 'DESC');

    if (from) {
      query.andWhere('inventory.fecha >= :from', { from });
    }
    if (to) {
      query.andWhere('inventory.fecha <= :to', { to });
    }

    return this.hydrateResponsibleNames(await query.getMany());
  }

  async findOne(id: number): Promise<Inventory> {
    const inventory = await this.inventoryRepository.findOne({
      where: { id },
      relations: { rollLines: true, supplyLines: true, bagLines: true }
    });
    if (!inventory) {
      throw new NotFoundException(`Inventario ${id} no encontrado.`);
    }

    return (await this.hydrateResponsibleNames([inventory]))[0];
  }

  private async hydrateResponsibleNames(inventories: Inventory[]): Promise<Inventory[]> {
    const userIds = [...new Set(inventories.map((inventory) => inventory.createdByUserId))];
    if (userIds.length === 0) return inventories;
    const users = await this.userRepository.findBy({ id: In(userIds) });
    const usersById = new Map(users.map((user) => [user.id, user]));

    for (const inventory of inventories) {
      const user = usersById.get(inventory.createdByUserId);
      if (!inventory.createdByName && user) {
        inventory.createdByName = `${user.firstName} ${user.lastName}`.trim() || user.username;
      }
    }
    return inventories;
  }

  async findReport(id: number) {
    const inventory = await this.findOne(id);
    const rollTotals = new Map<number, {
      rollId: number;
      category: InventoryRollCategory;
      nombre: string;
      anchoCm: number;
      consumoPromedioSemanal: number | null;
      semanasDisponibles: number | null;
      details: { weightKg: number; quantity: number; totalKg: number }[];
      totalKg: number;
    }>();

    const catalogRolls = await this.productRepository.find({
      where: { category: ProductCategory.ROLLO },
      order: { nombre: 'ASC', anchoCm: 'ASC' }
    });
    for (const roll of catalogRolls) {
      if (roll.anchoCm === null || roll.anchoCm === undefined || !roll.rollCategory) {
        throw new InternalServerErrorException(`El rollo ${roll.id} no tiene ancho o grupo configurado.`);
      }
      rollTotals.set(roll.id, {
        rollId: roll.id,
        category: roll.rollCategory,
        nombre: roll.nombre,
        anchoCm: roll.anchoCm,
        consumoPromedioSemanal: roll.consumoPromedioSemanal ?? null,
        semanasDisponibles: null,
        details: [],
        totalKg: 0
      });
    }

    for (const line of inventory.rollLines) {
      const lineTotal = this.roundToThree(line.weightKg * line.quantity);
      const summary = rollTotals.get(line.rollId) ?? {
        rollId: line.rollId,
        category: line.rollCategory,
        nombre: line.rollName,
        anchoCm: line.rollWidthCm,
        consumoPromedioSemanal: null,
        semanasDisponibles: null,
        details: [],
        totalKg: 0
      };
      summary.category = line.rollCategory;
      summary.nombre = line.rollName;
      summary.anchoCm = line.rollWidthCm;
      summary.details.push({
        weightKg: line.weightKg,
        quantity: line.quantity,
        totalKg: lineTotal
      });
      summary.totalKg = this.roundToThree(summary.totalKg + lineTotal);
      rollTotals.set(line.rollId, summary);
    }

    for (const roll of rollTotals.values()) {
      roll.semanasDisponibles = this.availableWeeks(
        roll.totalKg,
        roll.consumoPromedioSemanal
      );
    }

    return {
      ...inventory,
      rollCategories: INVENTORY_ROLL_CATEGORIES.map((category) => {
        const rolls = [...rollTotals.values()]
          .filter((roll) => roll.category === category)
          .sort((a, b) => a.nombre.localeCompare(b.nombre) || a.anchoCm - b.anchoCm);
        return {
          category,
          rolls,
          totalKg: this.roundToThree(rolls.reduce((total, item) => total + item.totalKg, 0))
        };
      }),
      rollTotals: [...rollTotals.values()].sort((a, b) =>
        INVENTORY_ROLL_CATEGORIES.indexOf(a.category) - INVENTORY_ROLL_CATEGORIES.indexOf(b.category) ||
        a.nombre.localeCompare(b.nombre) ||
        a.anchoCm - b.anchoCm
      ),
      totalRollKg: this.roundToThree(
        [...rollTotals.values()].reduce((total, item) => total + item.totalKg, 0)
      )
    };
  }

  async create(dto: CreateInventoryDto, actor: InventoryActor): Promise<Inventory> {
    const rollLines = dto.rollLines ?? [];
    const supplyLines = dto.supplyLines ?? [];
    const bagLines = dto.bagLines ?? [];
    this.requireInventoryLines(rollLines, supplyLines, bagLines);
    const user = await this.userRepository.findOneBy({ id: actor.id });
    const responsibleName = user
      ? `${user.firstName} ${user.lastName}`.trim() || user.username
      : actor.username;

    const id = await this.dataSource.transaction(async (manager) => {
      const products = manager.getRepository(Product);
      const rolls = await this.loadRolls(products, rollLines, new Set());
      const supplies = await this.loadSupplies(products, supplyLines, new Set());
      const bags = await this.loadBags(products, bagLines, new Set());
      const inventory = await manager.getRepository(Inventory).save(
        manager.getRepository(Inventory).create({
          fecha: dto.fecha,
          createdByUserId: actor.id,
          createdByUsername: actor.username,
          createdByName: responsibleName
        })
      );
      await this.saveRollLines(manager.getRepository(InventoryRollLine), inventory.id, rollLines, rolls);
      await this.saveSupplyLines(manager.getRepository(InventorySupplyLine), inventory.id, supplyLines, supplies);
      await this.saveBagLines(manager.getRepository(InventoryBagLine), inventory.id, bagLines, bags);
      return inventory.id;
    });

    return this.findOne(id);
  }

  async update(id: number, dto: UpdateInventoryDto): Promise<Inventory> {
    await this.dataSource.transaction(async (manager) => {
      const inventoryRepository = manager.getRepository(Inventory);
      const inventory = await inventoryRepository.findOne({
        where: { id },
        relations: { rollLines: true, supplyLines: true, bagLines: true }
      });
      if (!inventory) {
        throw new NotFoundException(`Inventario ${id} no encontrado.`);
      }

      const rollLines = dto.rollLines ?? inventory.rollLines.map((line) => ({
        rollId: line.rollId,
        weightKg: line.weightKg,
        quantity: line.quantity
      }));
      const supplyLines = dto.supplyLines ?? inventory.supplyLines.map((line) => ({
        supplyId: line.supplyId,
        quantity: line.quantity
      }));
      const bagLines = dto.bagLines ?? inventory.bagLines.map((line) => ({
        bagId: line.bagId,
        quantity: line.quantity
      }));
      this.requireInventoryLines(rollLines, supplyLines, bagLines);

      const existingRollIds = new Set(inventory.rollLines.map((line) => line.rollId));
      const existingSupplyIds = new Set(inventory.supplyLines.map((line) => line.supplyId));
      const existingBagIds = new Set(inventory.bagLines.map((line) => line.bagId));
      const products = manager.getRepository(Product);
      const rolls = await this.loadRolls(
        products,
        rollLines,
        existingRollIds
      );
      const supplies = await this.loadSupplies(
        products,
        supplyLines,
        existingSupplyIds
      );
      const bags = await this.loadBags(
        products,
        bagLines,
        existingBagIds
      );

      if (dto.fecha !== undefined) {
        inventory.fecha = dto.fecha;
        await inventoryRepository.save(inventory);
      }
      if (dto.rollLines !== undefined) {
        const lineRepository = manager.getRepository(InventoryRollLine);
        await lineRepository.delete({ inventoryId: id });
        await this.saveRollLines(lineRepository, id, rollLines, rolls, inventory.rollLines);
      }
      if (dto.supplyLines !== undefined) {
        const lineRepository = manager.getRepository(InventorySupplyLine);
        await lineRepository.delete({ inventoryId: id });
        await this.saveSupplyLines(lineRepository, id, supplyLines, supplies, inventory.supplyLines);
      }
      if (dto.bagLines !== undefined) {
        const lineRepository = manager.getRepository(InventoryBagLine);
        await lineRepository.delete({ inventoryId: id });
        await this.saveBagLines(lineRepository, id, bagLines, bags, inventory.bagLines);
      }
    });

    return this.findOne(id);
  }

  private async loadRolls(
    repository: Repository<Product>,
    lines: InventoryRollLineDto[],
    allowedInactiveIds: Set<number>
  ): Promise<Map<number, Product>> {
    const ids = [...new Set(lines.map((line) => line.rollId))];
    const items = ids.length ? await repository.find({ where: { id: In(ids) } }) : [];
    const byId = new Map(items.map((item) => [item.id, item]));
    if (items.length !== ids.length || items.some((item) =>
      item.category !== ProductCategory.ROLLO ||
      item.anchoCm === null ||
      item.anchoCm === undefined ||
      !item.rollCategory ||
      !item.activo && !allowedInactiveIds.has(item.id)
    )) {
      throw new BadRequestException('Selecciona rollos activos del catálogo.');
    }
    return byId;
  }

  private async loadSupplies(
    repository: Repository<Product>,
    lines: InventorySupplyLineDto[],
    allowedInactiveIds: Set<number>
  ): Promise<Map<number, Product>> {
    const ids = [...new Set(lines.map((line) => line.supplyId))];
    const items = ids.length ? await repository.find({ where: { id: In(ids) } }) : [];
    const byId = new Map(items.map((item) => [item.id, item]));
    if (items.length !== ids.length || items.some((item) =>
      item.category !== ProductCategory.INSUMO_ADICIONAL ||
      !item.unidad ||
      !item.activo && !allowedInactiveIds.has(item.id)
    )) {
      throw new BadRequestException('Selecciona insumos activos del catálogo.');
    }
    return byId;
  }

  private async loadBags(
    repository: Repository<Product>,
    lines: InventoryBagLineDto[],
    allowedInactiveIds: Set<number>
  ): Promise<Map<number, Product>> {
    const ids = [...new Set(lines.map((line) => line.bagId))];
    const items = ids.length ? await repository.find({ where: { id: In(ids) } }) : [];
    const byId = new Map(items.map((item) => [item.id, item]));
    if (items.length !== ids.length || items.some((item) =>
      item.category !== ProductCategory.BOLSA ||
      !Number.isInteger(item.cantidadPorPaquete) ||
      !item.cantidadPorPaquete ||
      !item.activo && !allowedInactiveIds.has(item.id)
    )) {
      throw new BadRequestException('Selecciona bolsas activas del catálogo.');
    }
    return byId;
  }

  private async saveRollLines(
    repository: Repository<InventoryRollLine>,
    inventoryId: number,
    lines: InventoryRollLineDto[],
    rolls: Map<number, Product>,
    existingLines: InventoryRollLine[] = []
  ): Promise<void> {
    if (!lines.length) {
      return;
    }
    await repository.save(lines.map((line) => {
      const roll = rolls.get(line.rollId);
      if (!roll) {
        throw new BadRequestException('El rollo seleccionado no existe.');
      }
      if (roll.anchoCm === null || roll.anchoCm === undefined || !roll.rollCategory) {
        throw new BadRequestException('El rollo seleccionado no tiene ancho o grupo configurado.');
      }
      const previous = existingLines.find((item) =>
        item.rollId === line.rollId &&
        Number(item.weightKg) === Number(line.weightKg) &&
        item.quantity === line.quantity
      );
      return repository.create({
        inventoryId,
        rollId: roll.id,
        rollName: previous?.rollName ?? roll.nombre,
        rollWidthCm: previous?.rollWidthCm ?? roll.anchoCm,
        rollCategory: previous?.rollCategory ?? roll.rollCategory,
        weightKg: line.weightKg,
        quantity: line.quantity
      });
    }));
  }

  private async saveSupplyLines(
    repository: Repository<InventorySupplyLine>,
    inventoryId: number,
    lines: InventorySupplyLineDto[],
    supplies: Map<number, Product>,
    existingLines: InventorySupplyLine[] = []
  ): Promise<void> {
    if (!lines.length) {
      return;
    }
    await repository.save(lines.map((line) => {
      const supply = supplies.get(line.supplyId);
      if (!supply) {
        throw new BadRequestException('El insumo seleccionado no existe.');
      }
      if (!supply.unidad) {
        throw new BadRequestException('El insumo seleccionado no tiene unidad configurada.');
      }
      const previous = existingLines.find((item) =>
        item.supplyId === line.supplyId &&
        Number(item.quantity) === Number(line.quantity)
      );
      return repository.create({
        inventoryId,
        supplyId: supply.id,
        supplyName: previous?.supplyName ?? supply.nombre,
        unit: previous?.unit ?? supply.unidad,
        quantity: line.quantity
      });
    }));
  }

  private async saveBagLines(
    repository: Repository<InventoryBagLine>,
    inventoryId: number,
    lines: InventoryBagLineDto[],
    bags: Map<number, Product>,
    existingLines: InventoryBagLine[] = []
  ): Promise<void> {
    if (!lines.length) {
      return;
    }
    await repository.save(lines.map((line) => {
      const bag = bags.get(line.bagId);
      const previous = existingLines.find((item) =>
        item.bagId === line.bagId && item.quantity === line.quantity
      ) ?? existingLines.find((item) => item.bagId === line.bagId);
      const cantidadPorPaquete = previous?.cantidadPorPaquete ?? bag?.cantidadPorPaquete;
      if (!bag || !cantidadPorPaquete) {
        throw new BadRequestException('La bolsa seleccionada no tiene cantidad por paquete configurada.');
      }
      return repository.create({
        inventoryId,
        bagId: bag.id,
        bagName: previous?.bagName ?? bag.nombre,
        cantidadPorPaquete,
        quantity: line.quantity,
        legacyRollLineId: previous?.legacyRollLineId ?? null,
        legacyRollWeightKg: previous?.legacyRollWeightKg ?? null
      });
    }));
  }

  private requireInventoryLines(
    rollLines: InventoryRollLineDto[],
    supplyLines: InventorySupplyLineDto[],
    bagLines: InventoryBagLineDto[]
  ): void {
    if (!rollLines.length && !supplyLines.length && !bagLines.length) {
      throw new BadRequestException('Agrega al menos un rollo, una bolsa o un insumo al inventario.');
    }
  }

  private toInventoryRoll(product: Product): InventoryRoll {
    if (product.anchoCm === null || product.anchoCm === undefined || !product.rollCategory) {
      throw new InternalServerErrorException(`El rollo ${product.id} no tiene ancho o grupo configurado.`);
    }

    return {
      id: product.id,
      nombre: product.nombre,
      anchoCm: product.anchoCm,
      category: product.rollCategory,
      consumoPromedioSemanal: product.consumoPromedioSemanal ?? null,
      activo: product.activo
    };
  }

  private toInventorySupply(product: Product): InventorySupply {
    if (!product.unidad) {
      throw new InternalServerErrorException(`El insumo ${product.id} no tiene unidad configurada.`);
    }

    return {
      id: product.id,
      nombre: product.nombre,
      unidad: product.unidad,
      activo: product.activo
    };
  }

  private toInventoryBag(product: Product) {
    if (!Number.isInteger(product.cantidadPorPaquete) || !product.cantidadPorPaquete) {
      throw new InternalServerErrorException(`La bolsa ${product.id} no tiene cantidad por paquete configurada.`);
    }

    return {
      id: product.id,
      nombre: product.nombre,
      cantidadPorPaquete: product.cantidadPorPaquete,
      activo: product.activo
    };
  }

  private requireText(value: string, message: string): string {
    const text = value?.trim();
    if (!text) {
      throw new BadRequestException(message);
    }
    return text;
  }

  private roundToThree(value: number): number {
    return Number(value.toFixed(3));
  }

  private availableWeeks(
    stockKg: number,
    weeklyConsumption: number | null
  ): number | null {
    if (weeklyConsumption === null) {
      return null;
    }
    if (weeklyConsumption === 0) {
      return 0;
    }
    return Number((stockKg / weeklyConsumption).toFixed(2));
  }
}
