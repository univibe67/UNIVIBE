using Microsoft.EntityFrameworkCore;
using UniVibe.Domain.Entities;

namespace UniVibe.Infrastructure.Persistence.Context
{
    public class UniVibeDbContext : DbContext
    {
        public UniVibeDbContext(DbContextOptions<UniVibeDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Event> Events { get; set; }
        public DbSet<PendingUser> PendingUsers { get; set; }
        public DbSet<EventCategory> EventCategories { get; set; }
        public DbSet<Faculty> Faculties { get; set; }
        public DbSet<Department> Departments { get; set; }
        public DbSet<University> Universities { get; set; }
        public DbSet<EventAttendee> EventAttendees { get; set; }
        public DbSet<Feedback> Feedbacks { get; set; }
        public DbSet<EventMessage> EventMessages { get; set; }
        public DbSet<AcademicDirectory> AcademicDirectories { get; set; }

        public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            var entries = ChangeTracker.Entries<BaseEntity>();

            foreach (var entry in entries)
            {
                switch (entry.State)
                {
                    case EntityState.Added:
                        break;

                    case EntityState.Modified:
                        entry.Entity.UpdatedAt = DateTime.UtcNow;
                        break;
                }
            }

            return base.SaveChangesAsync(cancellationToken);
        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Global Soft Delete Query Filters
            modelBuilder.Entity<User>().HasQueryFilter(u => !u.IsDeleted);
            modelBuilder.Entity<Event>().HasQueryFilter(e => !e.IsDeleted);
            modelBuilder.Entity<EventAttendee>().HasQueryFilter(ea => !ea.IsDeleted);
            modelBuilder.Entity<EventCategory>().HasQueryFilter(ec => !ec.IsDeleted);
            modelBuilder.Entity<University>().HasQueryFilter(u => !u.IsDeleted);
            modelBuilder.Entity<Faculty>().HasQueryFilter(f => !f.IsDeleted);
            modelBuilder.Entity<Department>().HasQueryFilter(d => !d.IsDeleted);
            modelBuilder.Entity<Feedback>().HasQueryFilter(f => !f.IsDeleted);
            modelBuilder.Entity<EventMessage>().HasQueryFilter(em => !em.IsDeleted);
            modelBuilder.Entity<PendingUser>().HasQueryFilter(pu => !pu.IsDeleted);
            modelBuilder.Entity<AcademicDirectory>().HasQueryFilter(ad => !ad.IsDeleted);

            modelBuilder.Entity<Faculty>()
                .HasOne(f => f.University)
                .WithMany(u => u.Faculties)
                .HasForeignKey(f => f.UniversityId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<University>(entity =>
            {
                entity.Property(u => u.Name).HasMaxLength(150).IsRequired();
                entity.Property(u => u.AcademicEmailDomain).HasMaxLength(100).IsRequired();
                entity.Property(u => u.StudentEmailDomain).HasMaxLength(100).IsRequired();
            });

            modelBuilder.Entity<Faculty>(entity =>
            {
                entity.Property(f => f.Name).HasMaxLength(100).IsRequired();
            });

            modelBuilder.Entity<Department>(entity =>
            {
                entity.Property(d => d.Name).HasMaxLength(100).IsRequired();

                entity.HasOne(d => d.Faculty)
                      .WithMany(f => f.Departments)
                      .HasForeignKey(d => d.FacultyId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<User>(entity =>
            {
                entity.Property(u => u.Email).HasMaxLength(256).IsRequired();
                entity.Property(u => u.FirstName).HasMaxLength(50).IsRequired();
                entity.Property(u => u.LastName).HasMaxLength(50).IsRequired();
                entity.Property(u => u.PhoneNumber).HasMaxLength(20);
                entity.Property(u => u.Username).HasMaxLength(20).IsRequired();
                entity.HasIndex(u => u.Username)
                      .IsUnique()
                      .HasFilter(@"""IsDeleted"" = false");
                entity.HasIndex(u => u.Email)
                      .IsUnique()
                      .HasFilter(@"""IsDeleted"" = false");

                entity.HasOne(u => u.Department)
                      .WithMany(d => d.Users)
                      .HasForeignKey(u => u.DepartmentId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<PendingUser>(entity =>
            {
                entity.HasIndex(pu => pu.Token);
                entity.HasIndex(pu => pu.Email);
            });

            modelBuilder.Entity<Event>(entity =>
            {
                entity.Property(e => e.Title).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Description).HasMaxLength(2000);
                entity.Property(e => e.Location).HasMaxLength(200);

                entity.HasIndex(e => e.EventDate);
                entity.HasIndex(e => e.Status);
                entity.HasIndex(e => e.UserId);
                entity.HasIndex(e => new { e.Status, e.IsActive, e.EventDate })
                      .HasFilter(@"""IsDeleted"" = false");
            });

            modelBuilder.Entity<EventAttendee>(entity =>
            {
                entity.HasKey(ea => ea.Id);

                entity.HasIndex(ea => new { ea.EventId, ea.UserId })
                      .IsUnique()
                      .HasFilter(@"""IsDeleted"" = false");

                entity.HasIndex(ea => ea.EventId)
                      .HasFilter(@"""IsDeleted"" = false");

                entity.HasOne(ea => ea.Event)
                      .WithMany(e => e.Attendees)
                      .HasForeignKey(ea => ea.EventId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(ea => ea.User)
                      .WithMany()
                      .HasForeignKey(ea => ea.UserId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<Feedback>(entity =>
            {
                entity.Property(f => f.Subject).HasMaxLength(100).IsRequired();
                entity.Property(f => f.Message).HasMaxLength(1000).IsRequired();

                entity.HasOne(f => f.User)
                      .WithMany(u => u.Feedbacks)
                      .HasForeignKey(f => f.UserId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            modelBuilder.Entity<EventMessage>(entity =>
            {
                entity.Property(em => em.Content).HasMaxLength(1000).IsRequired();

                entity.HasIndex(em => em.EventId);
                entity.HasIndex(em => em.CreatedAt);

                entity.HasOne(em => em.Event)
                      .WithMany(e => e.Messages)
                      .HasForeignKey(em => em.EventId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(em => em.User)
                      .WithMany(u => u.EventMessages)
                      .HasForeignKey(em => em.UserId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            modelBuilder.Entity<AcademicDirectory>(entity =>
            {
                entity.HasKey(a => a.Id);

                entity.Property(a => a.Email)
                      .IsRequired()
                      .HasMaxLength(256);

                entity.HasIndex(a => a.Email)
                      .IsUnique()
                      .HasFilter(@"""IsDeleted"" = false");

                entity.Property(a => a.Title)
                      .IsRequired()
                      .HasMaxLength(100);

                entity.Property(a => a.FirstName)
                      .IsRequired()
                      .HasMaxLength(100);

                entity.Property(a => a.LastName)
                      .IsRequired()
                      .HasMaxLength(100);

                entity.HasOne(a => a.University)
                      .WithMany()
                      .HasForeignKey(a => a.UniversityId)
                      .OnDelete(DeleteBehavior.Cascade);
            });
        }
    }
}