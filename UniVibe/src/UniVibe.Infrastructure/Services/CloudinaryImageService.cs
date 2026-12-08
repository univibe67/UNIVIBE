using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using UniVibe.Application.Common;
using UniVibe.Application.Exceptions;
using UniVibe.Application.Interfaces;

namespace UniVibe.Infrastructure.Services
{
    public class CloudinaryImageService : IImageService
    {
        private const long MaxFileSizeBytes = 5 * 1024 * 1024;

        private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
        {
            ".jpg", ".jpeg", ".png", ".webp"
        };

        private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
        {
            "image/jpeg", "image/png", "image/webp"
        };

        private static readonly byte[] JpegSignature = { 0xFF, 0xD8, 0xFF };
        private static readonly byte[] PngSignature = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };
        private static readonly byte[] WebpRiffSignature = { 0x52, 0x49, 0x46, 0x46 };
        private static readonly byte[] WebpSignature = { 0x57, 0x45, 0x42, 0x50 };

        private readonly Cloudinary _cloudinary;

        public CloudinaryImageService(IOptions<CloudinarySettings> config)
        {
            var settings = config.Value;

            if (string.IsNullOrWhiteSpace(settings.CloudName) ||
                string.IsNullOrWhiteSpace(settings.ApiKey) ||
                string.IsNullOrWhiteSpace(settings.ApiSecret))
            {
                throw new InvalidOperationException(
                    "Cloudinary ayarları ('CloudName', 'ApiKey', 'ApiSecret') eksik veya geçersiz.");
            }

            var account = new Account(
                settings.CloudName,
                settings.ApiKey,
                settings.ApiSecret
            );

            _cloudinary = new Cloudinary(account);
        }

        public async Task<(string Url, string PublicId)> UploadImageAsync(
            IFormFile file,
            string folderName,
            CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();

            if (file == null || file.Length == 0)
                throw new BadRequestException("Yüklenecek dosya bulunamadı.");

            if (file.Length > MaxFileSizeBytes)
                throw new BadRequestException("Yüklenen dosya 5 MB'dan büyük olamaz.");

            if (string.IsNullOrWhiteSpace(folderName) || folderName.Contains("..", StringComparison.Ordinal))
                throw new BadRequestException("Geçersiz klasör adı.");

            var normalizedFolder = folderName.Trim().Trim('/');
            if (string.IsNullOrWhiteSpace(normalizedFolder))
                throw new BadRequestException("Geçersiz klasör adı.");

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!AllowedExtensions.Contains(extension))
                throw new BadRequestException("Sadece .jpg, .jpeg, .png ve .webp formatında resimler yüklenebilir.");

            if (!string.IsNullOrWhiteSpace(file.ContentType) && !AllowedContentTypes.Contains(file.ContentType))
                throw new BadRequestException("Geçersiz dosya içerik türü.");

            using var stream = file.OpenReadStream();
            await ValidateImageSignatureAsync(stream, extension, cancellationToken);

            if (stream.CanSeek)
                stream.Position = 0;

            var transformation = normalizedFolder.Contains("Users", StringComparison.OrdinalIgnoreCase)
                ? new Transformation().Height(500).Width(500).Crop("fill").Gravity("face")
                : new Transformation().Width(1200).Crop("limit");

            var uploadParams = new ImageUploadParams
            {
                File = new FileDescription(file.FileName, stream),
                Folder = $"UniVibe/{normalizedFolder}",
                Transformation = transformation
            };

            var uploadResult = await _cloudinary.UploadAsync(uploadParams, cancellationToken);

            if (uploadResult.Error != null)
                throw new BadRequestException($"Fotoğraf yüklenirken hata oluştu: {uploadResult.Error.Message}");

            if (uploadResult.SecureUrl == null || string.IsNullOrWhiteSpace(uploadResult.PublicId))
                throw new InvalidOperationException("Cloudinary yükleme işlemi geçerli bir sonuç döndürmedi.");

            return (uploadResult.SecureUrl.ToString(), uploadResult.PublicId);
        }

        public async Task<bool> DeleteImageAsync(string publicId, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();

            if (string.IsNullOrWhiteSpace(publicId))
                return false;

            var deleteParams = new DeletionParams(publicId);
            var result = await _cloudinary.DestroyAsync(deleteParams);

            return string.Equals(result.Result, "ok", StringComparison.OrdinalIgnoreCase);
        }

        private static async Task ValidateImageSignatureAsync(
            Stream stream,
            string extension,
            CancellationToken cancellationToken)
        {
            var requiredBytes = extension switch
            {
                ".jpg" or ".jpeg" => 3,
                ".png" => 8,
                ".webp" => 12,
                _ => 0
            };

            if (requiredBytes == 0)
                throw new BadRequestException("Desteklenmeyen dosya uzantısı.");

            var header = new byte[12];
            var bytesRead = await ReadAtLeastAsync(stream, header, requiredBytes, cancellationToken);

            var isValid = extension switch
            {
                ".jpg" or ".jpeg" => bytesRead >= 3 &&
                    header.AsSpan(0, 3).SequenceEqual(JpegSignature),

                ".png" => bytesRead >= 8 &&
                    header.AsSpan(0, 8).SequenceEqual(PngSignature),

                ".webp" => bytesRead >= 12 &&
                    header.AsSpan(0, 4).SequenceEqual(WebpRiffSignature) &&
                    header.AsSpan(8, 4).SequenceEqual(WebpSignature),

                _ => false
            };

            if (!isValid)
                throw new BadRequestException("Dosya içeriği seçilen resim formatıyla eşleşmiyor.");
        }

        private static async Task<int> ReadAtLeastAsync(
            Stream stream,
            byte[] buffer,
            int minimumBytes,
            CancellationToken cancellationToken)
        {
            var totalRead = 0;
            while (totalRead < minimumBytes)
            {
                var read = await stream.ReadAsync(buffer.AsMemory(totalRead, minimumBytes - totalRead), cancellationToken);
                if (read == 0)
                    break;

                totalRead += read;
            }

            return totalRead;
        }
    }
}