import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class HrService {
  constructor(private prisma: PrismaService) {}
  list(organizationId: string) {
    return this.prisma.employee.findMany({ where: { organizationId }, include: { department: true }, orderBy: { name: 'asc' } });
  }
  async create(organizationId: string, dto: { name: string; email: string; designation?: string; departmentId?: string }) {
    return this.prisma.employee.create({ data: { organizationId, name: dto.name, email: dto.email, designation: dto.designation, departmentId: dto.departmentId } });
  }
  async get(organizationId: string, id: string) {
    const employee = await this.prisma.employee.findFirst({ where: { id, organizationId }, include: { department: true, attendances: true } });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }
  update(organizationId: string, id: string, dto: any) {
    return this.prisma.employee.updateMany({ where: { id, organizationId }, data: dto });
  }
  async remove(organizationId: string, id: string) {
    return this.prisma.employee.updateMany({ where: { id, organizationId }, data: { status: 'INACTIVE' } });
  }
  attendance(organizationId: string, dto: { employeeId: string; date: string; checkIn?: string; checkOut?: string; status?: 'PRESENT' | 'LATE' | 'REMOTE' | 'ABSENT' }) {
    return this.prisma.attendance.upsert({
      where: { employeeId_date: { employeeId: dto.employeeId, date: new Date(dto.date) } },
      update: {
        checkIn: dto.checkIn ? new Date(dto.checkIn) : undefined,
        checkOut: dto.checkOut ? new Date(dto.checkOut) : undefined,
        status: dto.status,
      },
      create: {
        employeeId: dto.employeeId,
        date: new Date(dto.date),
        checkIn: dto.checkIn ? new Date(dto.checkIn) : undefined,
        checkOut: dto.checkOut ? new Date(dto.checkOut) : undefined,
        status: dto.status || 'PRESENT',
      },
    });
  }
}
