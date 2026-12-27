# App.xcodeproj'a (yalnız denemenin kopyasında) uygulamanın içinde çalışan test hedefini ve şemasını ekler.
# Kullanım: ruby hazirla.rb <App.xcodeproj> <deneme klasörü>
require "xcodeproj"

yol, deneme = ARGV
proje = Xcodeproj::Project.open(yol)
uygulama = proje.targets.find { |t| t.name == "App" } or abort "App hedefi yok"
hedef = proje.new_target(:unit_test_bundle, "SatinAlmaDenemesi", :ios, "16.0", nil, :swift)
grup = proje.main_group.new_group("SatinAlmaDenemesi")
hedef.add_file_references([grup.new_file(File.join(deneme, "SatinAlma.swift"))])
hedef.add_resources([grup.new_file(File.join(deneme, "Urunler.storekit"))])
hedef.add_dependency(uygulama)
hedef.build_configurations.each do |c|
  c.build_settings.merge!(
    "TEST_HOST" => "$(BUILT_PRODUCTS_DIR)/App.app/App",
    "BUNDLE_LOADER" => "$(TEST_HOST)",
    "PRODUCT_BUNDLE_IDENTIFIER" => "com.vardan.enstruman.deneme",
    "PRODUCT_NAME" => "$(TARGET_NAME)",
    "GENERATE_INFOPLIST_FILE" => "YES",
    "SWIFT_VERSION" => "5.0",
    "TARGETED_DEVICE_FAMILY" => "1",
    "IPHONEOS_DEPLOYMENT_TARGET" => "16.0"
  )
end
proje.save

sema = Xcodeproj::XCScheme.new
sema.add_build_target(uygulama)
sema.add_test_target(hedef)
sema.set_launch_target(uygulama)
sema.save_as(yol, "SatinAlmaDenemesi", true)
puts "hazır: #{proje.targets.map(&:name).join(', ')}"
