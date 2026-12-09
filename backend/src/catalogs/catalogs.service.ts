import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCatalogItemDto, UpdateCatalogItemDto } from './dto/catalog-item.dto';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';
import { Product } from './product.entity';
import { ProductCategory } from './product-category.enum';
import { Supplier } from './supplier.entity';

@Injectable()
export class CatalogsService {
  constructor(
    @InjectRepository(Supplier)
    private readonly supplierRepository: Repository<Supplier>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>
  ) {}

  async findSuppliers(activeOnly: boolean) {
    const suppliers = await this.supplierRepository.find({
      where: activeOnly ? { activo: true } : {},
      order: { nombre: 'ASC' }
    });
    return suppliers.map((supplier) => ({
      ...supplier,
      nit: supplier.nit ?? '',
      razonSocial: supplier.razonSocial ?? supplier.nombre
    }));
  }

  findProducts(activeOnly: boolean, category?: ProductCategory) {
    return this.productRepository.find({
      where: {
        ...(activeOnly && { activo: true }),
        ...(category && { category })
      },
      order: { category: 'ASC', nombre: 'ASC', anchoCm: 'ASC' }
    });
  }

  async createSupplier(dto: CreateSupplierDto) {
    const nit = dto.nit.trim();
    const razonSocial = dto.razonSocial.trim();
    this.validateName(razonSocial);
    this.validateNit(nit);
    if (await this.findSupplierByNit(nit)) {
      throw new ConflictException('Ya existe un proveedor con ese NIT.');
    }
    if (await this.supplierRepository.findOne({ where: { nombre: razonSocial } })) {
      throw new ConflictException('Ya existe un proveedor con esa razón social.');
    }

    return this.supplierRepository.save(
      this.supplierRepository.create({ nombre: razonSocial, nit, razonSocial })
    );
  }

  async createProduct(dto: CreateCatalogItemDto) {
    const nombre = dto.nombre.trim();
    this.validateName(nombre);
    const details = this.getProductDetails(dto.category, dto, true);
    await this.ensureUniqueProduct(dto.category, nombre, details.anchoCm);

    return this.productRepository.save(this.productRepository.create({
      nombre,
      category: dto.category,
      ...details
    }));
  }

  async updateSupplier(id: number, dto: UpdateSupplierDto) {
    const supplier = await this.supplierRepository.findOne({ where: { id } });
    if (!supplier) {
      throw new NotFoundException(`Proveedor ${id} no encontrado.`);
    }

    if (dto.nit !== undefined) {
      const nit = dto.nit.trim();
      this.validateNit(nit);
      if (await this.findSupplierByNit(nit, id)) {
        throw new ConflictException('Ya existe un proveedor con ese NIT.');
      }
      supplier.nit = nit;
    }

    if (dto.razonSocial !== undefined) {
      const razonSocial = dto.razonSocial.trim();
      this.validateName(razonSocial);
      const duplicate = await this.supplierRepository.findOne({ where: { nombre: razonSocial } });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException('Ya existe un proveedor con esa razón social.');
      }
      supplier.nombre = razonSocial;
      supplier.razonSocial = razonSocial;
    }
    if (dto.activo !== undefined) {
      supplier.activo = dto.activo;
    }

    return this.supplierRepository.save(supplier);
  }

  async updateProduct(id: number, dto: UpdateCatalogItemDto) {
    const product = await this.productRepository.findOne({ where: { id } });
    if (!product) {
      throw new NotFoundException(`Producto ${id} no encontrado.`);
    }

    const nombre = dto.nombre === undefined ? product.nombre : dto.nombre.trim();
    this.validateName(nombre);
    const category = dto.category ?? product.category;
    const categoryChanged = category !== product.category;
    const details = this.getProductDetails(category, {
      anchoCm: category === ProductCategory.ROLLO
        ? dto.anchoCm ?? (categoryChanged ? undefined : product.anchoCm ?? undefined)
        : dto.anchoCm,
      rollCategory: category === ProductCategory.ROLLO
        ? dto.rollCategory ?? (categoryChanged ? undefined : product.rollCategory ?? undefined)
        : dto.rollCategory,
      unidad: category === ProductCategory.MATERIA_PRIMA ||
        category === ProductCategory.INSUMO_ADICIONAL
        ? dto.unidad ?? (categoryChanged ? undefined : product.unidad ?? undefined)
        : dto.unidad,
      cantidadPorPaquete: category === ProductCategory.BOLSA
        ? dto.cantidadPorPaquete ??
          (categoryChanged ? undefined : product.cantidadPorPaquete ?? undefined)
        : dto.cantidadPorPaquete,
      consumoPromedioSemanal: category === ProductCategory.ROLLO
        ? dto.consumoPromedioSemanal ??
          (categoryChanged ? undefined : product.consumoPromedioSemanal ?? undefined)
        : dto.consumoPromedioSemanal
    }, categoryChanged && category === ProductCategory.ROLLO);
    await this.ensureUniqueProduct(category, nombre, details.anchoCm, id);

    product.nombre = nombre;
    product.category = category;
    product.anchoCm = details.anchoCm;
    product.rollCategory = details.rollCategory;
    product.unidad = details.unidad;
    product.cantidadPorPaquete = details.cantidadPorPaquete;
    product.consumoPromedioSemanal = details.consumoPromedioSemanal;
    if (dto.activo !== undefined) {
      product.activo = dto.activo;
    }

    return this.productRepository.save(product);
  }

  private validateNit(nit: string): void {
    if (!nit || !this.normalizeNit(nit)) {
      throw new BadRequestException('El NIT es obligatorio.');
    }
  }

  private async findSupplierByNit(nit: string, exceptId?: number): Promise<Supplier | undefined> {
    const normalizedNit = this.normalizeNit(nit);
    const suppliers = await this.supplierRepository.find();
    return suppliers.find((supplier) =>
      supplier.id !== exceptId &&
      !!supplier.nit &&
      this.normalizeNit(supplier.nit) === normalizedNit
    );
  }

  private normalizeNit(nit: string): string {
    return nit.toLocaleLowerCase().replace(/[\s.-]/g, '');
  }

  private validateName(nombre: string): void {
    if (!nombre) {
      throw new BadRequestException('El nombre es obligatorio.');
    }
  }

  private getProductDetails(
    category: ProductCategory,
    details: Pick<CreateCatalogItemDto, 'anchoCm' | 'rollCategory' | 'unidad' | 'cantidadPorPaquete' | 'consumoPromedioSemanal'>,
    requireRollConsumption = false
  ): Pick<Product, 'anchoCm' | 'rollCategory' | 'unidad' | 'cantidadPorPaquete' | 'consumoPromedioSemanal'> {
    if (category === ProductCategory.MATERIA_PRIMA) {
      const unidad = details.unidad?.trim();
      if (
        details.anchoCm !== undefined ||
        details.rollCategory !== undefined ||
        details.cantidadPorPaquete !== undefined ||
        details.consumoPromedioSemanal !== undefined ||
        (unidad !== undefined && unidad.length > 30)
      ) {
        throw new BadRequestException(
          'La materia prima admite una unidad de medida opcional de hasta 30 caracteres y no admite detalles de rollo, paquete ni consumo semanal.'
        );
      }
      return {
        anchoCm: null,
        rollCategory: null,
        unidad: unidad || null,
        cantidadPorPaquete: null,
        consumoPromedioSemanal: null
      };
    }

    if (category === ProductCategory.ROLLO) {
      if (
        !Number.isInteger(details.anchoCm) ||
        details.anchoCm! < 1 ||
        details.anchoCm! > 999 ||
        !details.rollCategory ||
        details.unidad !== undefined ||
        details.cantidadPorPaquete !== undefined ||
        requireRollConsumption && details.consumoPromedioSemanal === undefined ||
        details.consumoPromedioSemanal !== undefined &&
          (!Number.isFinite(details.consumoPromedioSemanal) ||
            details.consumoPromedioSemanal < 0 ||
            details.consumoPromedioSemanal > 999999999.999 ||
            Number(details.consumoPromedioSemanal.toFixed(3)) !== details.consumoPromedioSemanal)
      ) {
        throw new BadRequestException('El rollo requiere ancho y grupo válidos, y un consumo promedio semanal entre 0 y 999999999.999 con hasta 3 decimales.');
      }
      return {
        anchoCm: details.anchoCm,
        rollCategory: details.rollCategory,
        unidad: null,
        cantidadPorPaquete: null,
        consumoPromedioSemanal: details.consumoPromedioSemanal ?? null
      };
    }

    if (category === ProductCategory.INSUMO_ADICIONAL) {
      const unidad = details.unidad?.trim();
      if (
        !unidad ||
        unidad.length > 30 ||
        details.anchoCm !== undefined ||
        details.rollCategory !== undefined ||
        details.cantidadPorPaquete !== undefined ||
        details.consumoPromedioSemanal !== undefined
      ) {
        throw new BadRequestException('El insumo requiere una unidad de hasta 30 caracteres.');
      }
      return {
        anchoCm: null,
        rollCategory: null,
        unidad,
        cantidadPorPaquete: null,
        consumoPromedioSemanal: null
      };
    }

    if (category === ProductCategory.BOLSA) {
      if (
        !Number.isInteger(details.cantidadPorPaquete) ||
        details.cantidadPorPaquete! < 1 ||
        details.anchoCm !== undefined ||
        details.rollCategory !== undefined ||
        details.unidad !== undefined ||
        details.consumoPromedioSemanal !== undefined
      ) {
        throw new BadRequestException('La bolsa requiere una cantidad entera positiva por paquete.');
      }
      return {
        anchoCm: null,
        rollCategory: null,
        unidad: null,
        cantidadPorPaquete: details.cantidadPorPaquete,
        consumoPromedioSemanal: null
      };
    }

    throw new BadRequestException('Selecciona una categoría de producto válida.');
  }

  private async ensureUniqueProduct(
    category: ProductCategory,
    nombre: string,
    anchoCm: number | null | undefined,
    exceptId?: number
  ): Promise<void> {
    const products = await this.productRepository.find({ where: { category } });
    const duplicate = products.some((product) =>
      product.id !== exceptId &&
      product.nombre.trim().toLocaleLowerCase() === nombre.trim().toLocaleLowerCase() &&
      (category !== ProductCategory.ROLLO || product.anchoCm === anchoCm)
    );
    if (duplicate) {
      throw new ConflictException(
        category === ProductCategory.ROLLO
          ? 'Ya existe un rollo con ese nombre y medida.'
          : 'Ya existe un producto con ese nombre en la categoría seleccionada.'
      );
    }
  }
}
